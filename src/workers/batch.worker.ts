/// <reference lib="webworker" />
import JSZip from 'jszip';

export type BatchWorkerRequest =
  | {
      type: 'PARSE_INPUT';
      mode: 'csv' | 'lines';
      rawText: string;
      delimiter?: ',' | ';' | '\t';
    }
  | {
      type: 'BUILD_ZIP';
      jobId: string;
      entries: Array<{
        index: number;
        filename: string;
        mimeType: string;
        data: ArrayBuffer;
      }>;
      includeManifestCsv?: boolean;
      manifestRows?: Array<{ filename: string; payload: string }>;
    }
  | {
      type: 'CANCEL';
      jobId: string;
    };

export type BatchWorkerResponse =
  | {
      type: 'PARSED';
      headers: string[];
      rows: string[][];
      formulaWarningsCount: number;
      skippedEmptyRows: number;
    }
  | {
      type: 'PROGRESS';
      jobId: string;
      completed: number;
      total: number;
      percent: number;
    }
  | {
      type: 'ZIP_READY';
      jobId: string;
      zipBuffer: ArrayBuffer;
      fileCount: number;
    }
  | {
      type: 'CANCELLED';
      jobId: string;
    }
  | {
      type: 'ERROR';
      jobId?: string;
      message: string;
    };

const FORMULA_PREFIX_RE = /^[\t\r=+\-@]/;
const cancelledJobs = new Set<string>();

function hasFormulaPrefix(cell: string): boolean {
  return FORMULA_PREFIX_RE.test(cell.trimStart());
}

function neutralizeCsvCell(cell: string): string {
  const flat = cell.replace(/\r?\n/g, ' ');
  const safe = hasFormulaPrefix(flat) ? `'${flat}` : flat;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

function detectDelimiter(sample: string): ',' | ';' | '\t' {
  const firstLine = sample.split(/\r?\n/)[0] ?? '';
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  const tabs = (firstLine.match(/\t/g) ?? []).length;
  if (semicolons > commas && semicolons >= tabs) return ';';
  if (tabs > commas && tabs > semicolons) return '\t';
  return ',';
}

/**
 * Pure RFC-4180 CSV parser (supports quoted fields, escaped "" quotes, and embedded newlines).
 */
function parseRfc4180Csv(input: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = input.replace(/^\uFEFF/, '');

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i] ?? '';
    const next = normalized[i + 1] ?? '';

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field.trim());
    rows.push(row);
  }

  return rows;
}

self.onmessage = (event: MessageEvent<BatchWorkerRequest>) => {
  const msg = event.data;

  if (msg.type === 'CANCEL') {
    cancelledJobs.add(msg.jobId);
    const resp: BatchWorkerResponse = { type: 'CANCELLED', jobId: msg.jobId };
    self.postMessage(resp);
    return;
  }

  if (msg.type === 'PARSE_INPUT') {
    try {
      let skippedEmptyRows = 0;
      let formulaWarningsCount = 0;

      if (msg.mode === 'lines') {
        const lines = msg.rawText.split(/\r?\n/);
        const rows: string[][] = [];
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) {
            skippedEmptyRows += 1;
            continue;
          }
          if (hasFormulaPrefix(trimmed)) {
            formulaWarningsCount += 1;
          }
          rows.push([trimmed]);
        }
        const resp: BatchWorkerResponse = {
          type: 'PARSED',
          headers: ['Contenido'],
          rows,
          formulaWarningsCount,
          skippedEmptyRows,
        };
        self.postMessage(resp);
        return;
      }

      const delim = msg.delimiter ?? detectDelimiter(msg.rawText);
      const rawRows = parseRfc4180Csv(msg.rawText, delim);
      const nonEmptyRows: string[][] = [];

      for (const r of rawRows) {
        const isBlank = r.every((cell) => cell.trim() === '');
        if (isBlank) {
          skippedEmptyRows += 1;
          continue;
        }
        nonEmptyRows.push(r);
      }

      if (nonEmptyRows.length === 0) {
        const resp: BatchWorkerResponse = {
          type: 'PARSED',
          headers: [],
          rows: [],
          formulaWarningsCount: 0,
          skippedEmptyRows,
        };
        self.postMessage(resp);
        return;
      }

      const firstRow = nonEmptyRows[0] ?? [];
      const hasMultipleRows = nonEmptyRows.length > 1;
      const headers = hasMultipleRows
        ? firstRow.map((h, idx) => h || `Columna ${idx + 1}`)
        : firstRow.map((_, idx) => `Columna ${idx + 1}`);
      const dataRows = hasMultipleRows ? nonEmptyRows.slice(1) : nonEmptyRows;

      for (const r of dataRows) {
        for (const cell of r) {
          if (hasFormulaPrefix(cell)) {
            formulaWarningsCount += 1;
          }
        }
      }

      const resp: BatchWorkerResponse = {
        type: 'PARSED',
        headers,
        rows: dataRows,
        formulaWarningsCount,
        skippedEmptyRows,
      };
      self.postMessage(resp);
    } catch (err) {
      const resp: BatchWorkerResponse = {
        type: 'ERROR',
        message: err instanceof Error ? err.message : 'Error al analizar los datos CSV.',
      };
      self.postMessage(resp);
    }
    return;
  }

  if (msg.type === 'BUILD_ZIP') {
    cancelledJobs.delete(msg.jobId);
    void (async () => {
      try {
        const zip = new JSZip();
        const total = msg.entries.length;

        for (let i = 0; i < total; i++) {
          if (cancelledJobs.has(msg.jobId)) {
            const resp: BatchWorkerResponse = { type: 'CANCELLED', jobId: msg.jobId };
            self.postMessage(resp);
            return;
          }
          const entry = msg.entries[i];
          if (!entry) continue;
          zip.file(entry.filename, new Uint8Array(entry.data));
        }

        if (msg.includeManifestCsv && msg.manifestRows && msg.manifestRows.length > 0) {
          const lines = ['"archivo","contenido"'];
          for (const row of msg.manifestRows) {
            lines.push(`${neutralizeCsvCell(row.filename)},${neutralizeCsvCell(row.payload)}`);
          }
          zip.file('resumen-lote.csv', lines.join('\r\n'));
        }

        const zipBuffer = await zip.generateAsync(
          {
            type: 'arraybuffer',
            compression: 'DEFLATE',
            compressionOptions: { level: 6 },
          },
          (meta) => {
            if (cancelledJobs.has(msg.jobId)) return;
            const resp: BatchWorkerResponse = {
              type: 'PROGRESS',
              jobId: msg.jobId,
              completed: total,
              total,
              percent: Math.round(meta.percent),
            };
            self.postMessage(resp);
          },
        );

        if (cancelledJobs.has(msg.jobId)) {
          const resp: BatchWorkerResponse = { type: 'CANCELLED', jobId: msg.jobId };
          self.postMessage(resp);
          return;
        }

        const resp: BatchWorkerResponse = {
          type: 'ZIP_READY',
          jobId: msg.jobId,
          zipBuffer,
          fileCount: total,
        };
        self.postMessage(resp, [zipBuffer]);
      } catch (err) {
        const resp: BatchWorkerResponse = {
          type: 'ERROR',
          jobId: msg.jobId,
          message: err instanceof Error ? err.message : 'Error generando el archivo ZIP.',
        };
        self.postMessage(resp);
      }
    })();
  }
};
