import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  FileSpreadsheet,
  Layers,
  Loader2,
  ShieldAlert,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import { generatePureSvgString, generateRasterQrBlob } from '../../core/qrEngine';
import type { QRProjectState } from '../../core/types';
import { triggerBrowserDownload } from '../../services/exporter';
import { hasCsvFormulaPrefix, sanitizeBatchFilename } from '../../services/sanitizer';
import { useQRStore } from '../../store/useQRStore';
import type {
  BatchWorkerRequest,
  BatchWorkerResponse,
} from '../../workers/batch.worker';

type BatchFormat = 'png' | 'webp' | 'svg';
type BatchResolution = 512 | 1024 | 2048;

const SAMPLE_CSV = [
  'nombre,contenido',
  'mesa-01,https://sebasrs79.github.io/generadorqr/?mesa=1',
  'mesa-02,https://sebasrs79.github.io/generadorqr/?mesa=2',
  'mesa-03,https://sebasrs79.github.io/generadorqr/?mesa=3',
  'mesa-04,https://sebasrs79.github.io/generadorqr/?mesa=4',
  '=CMD|../inyeccion,https://sebasrs79.github.io/generadorqr/?mesa=5',
].join('\n');

const MAX_RECOMMENDED_ROWS = 500;

interface NormalizedRow {
  index: number;
  payload: string;
  rawName: string;
  sanitizedFilename: string;
  formulaFlagged: boolean;
}

export function BatchWorkspace() {
  const project = useQRStore((s) => s.project);
  const showToast = useQRStore((s) => s.showToast);

  const workerRef = useRef<Worker | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const activeJobIdRef = useRef<string | null>(null);
  const cancelledRef = useRef(false);

  const [inputMode, setInputMode] = useState<'csv' | 'lines'>('csv');
  const [rawText, setRawText] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [formulaWarningsCount, setFormulaWarningsCount] = useState(0);
  const [skippedEmptyRows, setSkippedEmptyRows] = useState(0);

  const [contentColIdx, setContentColIdx] = useState(0);
  const [nameColIdx, setNameColIdx] = useState(-1); // -1 = autonumerado
  const [batchFormat, setBatchFormat] = useState<BatchFormat>('png');
  const [batchResolution, setBatchResolution] = useState<BatchResolution>(512);
  const [includeManifestCsv, setIncludeManifestCsv] = useState(true);

  const [isRunning, setIsRunning] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  const [lastZipResult, setLastZipResult] = useState<{
    fileCount: number;
    bytes: number;
    fileName: string;
  } | null>(null);

  useEffect(() => {
    const worker = new Worker(
      new URL('../../workers/batch.worker.ts', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<BatchWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'PARSED') {
        setHeaders(msg.headers);
        setParsedRows(msg.rows);
        setFormulaWarningsCount(msg.formulaWarningsCount);
        setSkippedEmptyRows(msg.skippedEmptyRows);

        // Smart default column selection
        if (msg.headers.length >= 2) {
          const urlCol = msg.headers.findIndex((h) =>
            /url|contenido|content|data|link|texto/i.test(h),
          );
          const nameCol = msg.headers.findIndex((h) =>
            /nombre|name|archivo|file|id|etiqueta/i.test(h),
          );
          setContentColIdx(urlCol >= 0 ? urlCol : 1);
          setNameColIdx(nameCol >= 0 ? nameCol : 0);
        } else {
          setContentColIdx(0);
          setNameColIdx(-1);
        }
      } else if (msg.type === 'PROGRESS') {
        if (msg.jobId !== activeJobIdRef.current) return;
        const scaled = Math.min(99, 75 + Math.round(msg.percent * 0.25));
        setProgressPct(scaled);
        setProgressLabel(`Comprimiendo ZIP en Web Worker (${msg.percent}%)...`);
      } else if (msg.type === 'ZIP_READY') {
        if (msg.jobId !== activeJobIdRef.current) return;
        const blob = new Blob([msg.zipBuffer], { type: 'application/zip' });
        const fileName = `lote-qrs-${msg.fileCount}-archivos-${Date.now()}.zip`;
        triggerBrowserDownload(blob, fileName);
        setIsRunning(false);
        setProgressPct(100);
        setProgressLabel(`ZIP completado (${msg.fileCount} códigos QR).`);
        setLastZipResult({ fileCount: msg.fileCount, bytes: blob.size, fileName });
        activeJobIdRef.current = null;
        showToast(
          `Lote ZIP descargado con ${msg.fileCount} códigos QR (${Math.round(blob.size / 1024)} KB).`,
          'success',
        );
      } else if (msg.type === 'CANCELLED') {
        setIsRunning(false);
        setProgressLabel('Operación cancelada por el usuario.');
        activeJobIdRef.current = null;
        showToast('Generación por lote cancelada.', 'info');
      } else if (msg.type === 'ERROR') {
        setIsRunning(false);
        setProgressLabel('');
        activeJobIdRef.current = null;
        showToast(msg.message, 'error');
      }
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, [showToast]);

  // Trigger CSV / line parsing inside batch.worker.ts whenever input changes
  useEffect(() => {
    const worker = workerRef.current;
    if (!worker) return;
    if (!rawText.trim()) {
      setHeaders([]);
      setParsedRows([]);
      setFormulaWarningsCount(0);
      setSkippedEmptyRows(0);
      return;
    }

    const timer = window.setTimeout(() => {
      const req: BatchWorkerRequest = {
        type: 'PARSE_INPUT',
        mode: inputMode,
        rawText,
      };
      worker.postMessage(req);
    }, 150);

    return () => window.clearTimeout(timer);
  }, [rawText, inputMode]);

  // Compute sanitized & deterministically deduplicated job rows
  const normalizedRows = useMemo<NormalizedRow[]>(() => {
    const usedNames = new Map<string, number>();
    const ext = batchFormat;
    const output: NormalizedRow[] = [];

    for (let i = 0; i < parsedRows.length; i++) {
      const row = parsedRows[i];
      if (!row) continue;
      const payload = (row[contentColIdx] ?? '').trim();
      if (!payload) continue;

      const rawName = nameColIdx >= 0 ? (row[nameColIdx] ?? '') : '';
      const baseSlug = sanitizeBatchFilename(rawName, i);
      const seenCount = usedNames.get(baseSlug) ?? 0;
      usedNames.set(baseSlug, seenCount + 1);
      const uniqueBase = seenCount === 0 ? baseSlug : `${baseSlug}-${seenCount + 1}`;

      output.push({
        index: i,
        payload,
        rawName: rawName || `qr-${String(i + 1).padStart(3, '0')}`,
        sanitizedFilename: `${uniqueBase}.${ext}`,
        formulaFlagged: hasCsvFormulaPrefix(rawName) || hasCsvFormulaPrefix(payload),
      });
    }

    return output;
  }, [parsedRows, contentColIdx, nameColIdx, batchFormat]);

  const handleCsvFileUpload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('El archivo CSV excede el límite máximo de 5 MB.', 'error');
      return;
    }
    const text = await file.text();
    setInputMode('csv');
    setRawText(text);
    showToast(`Archivo "${file.name}" cargado en el analizador CSV.`, 'info');
  };

  const handleCancelJob = () => {
    cancelledRef.current = true;
    const jobId = activeJobIdRef.current;
    if (jobId && workerRef.current) {
      const req: BatchWorkerRequest = { type: 'CANCEL', jobId };
      workerRef.current.postMessage(req);
    } else {
      setIsRunning(false);
    }
  };

  const handleGenerateZip = async () => {
    const worker = workerRef.current;
    if (!worker || normalizedRows.length === 0) return;

    const jobId = `batch_${Date.now()}`;
    activeJobIdRef.current = jobId;
    cancelledRef.current = false;
    setIsRunning(true);
    setProgressPct(2);
    setProgressLabel(`Generando 0 / ${normalizedRows.length} códigos QR con estilo activo...`);
    setLastZipResult(null);

    try {
      const entries: Array<{
        index: number;
        filename: string;
        mimeType: string;
        data: ArrayBuffer;
      }> = [];
      const transferables: Transferable[] = [];
      const manifestRows: Array<{ filename: string; payload: string }> = [];

      const total = normalizedRows.length;

      for (let i = 0; i < total; i++) {
        if (cancelledRef.current) {
          setIsRunning(false);
          setProgressLabel('Operación cancelada.');
          activeJobIdRef.current = null;
          return;
        }

        const item = normalizedRows[i];
        if (!item) continue;

        const rowState: QRProjectState = {
          ...structuredClone(project),
          activeTab: 'url',
          tabData: {
            ...structuredClone(project.tabData),
            url: { text: item.payload },
          },
          compiledPayload: item.payload,
        };

        let buffer: ArrayBuffer;
        let mimeType: string;

        if (batchFormat === 'svg') {
          const svgText = await generatePureSvgString(rowState, batchResolution);
          buffer = new TextEncoder().encode(svgText).buffer;
          mimeType = 'image/svg+xml';
        } else {
          const { blob } = await generateRasterQrBlob(rowState, batchFormat, batchResolution);
          buffer = await blob.arrayBuffer();
          mimeType = batchFormat === 'webp' ? 'image/webp' : 'image/png';
        }

        entries.push({
          index: item.index,
          filename: item.sanitizedFilename,
          mimeType,
          data: buffer,
        });
        transferables.push(buffer);
        manifestRows.push({ filename: item.sanitizedFilename, payload: item.payload });

        const genPct = Math.round(((i + 1) / total) * 75);
        setProgressPct(genPct);
        setProgressLabel(`Renderizando ${i + 1} / ${total} códigos QR...`);

        // Yield cooperatively so UI & Cancel button stay responsive
        if ((i + 1) % 3 === 0) {
          await new Promise((r) => window.setTimeout(r, 0));
        }
      }

      if (cancelledRef.current) {
        setIsRunning(false);
        activeJobIdRef.current = null;
        return;
      }

      setProgressLabel('Empaquetando archivo .ZIP en Web Worker...');
      const req: BatchWorkerRequest = {
        type: 'BUILD_ZIP',
        jobId,
        entries,
        includeManifestCsv,
        manifestRows,
      };
      worker.postMessage(req, transferables);
    } catch (err) {
      setIsRunning(false);
      activeJobIdRef.current = null;
      showToast(
        err instanceof Error ? err.message : 'Error generando el lote de códigos QR.',
        'error',
      );
    }
  };

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.95fr)]">
      {/* Left Card: CSV / Line List Input & Column Mapping */}
      <section aria-label="Entrada de datos para generación masiva" className="hmi-card space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hmi-border pb-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-hmi-primary">
            <Layers className="h-5 w-5 text-hmi-accent" aria-hidden="true" />
            Modo Lote (CSV / Lista → ZIP)
          </h2>
          <button
            type="button"
            id="btn-load-sample-csv"
            onClick={() => {
              setInputMode('csv');
              setRawText(SAMPLE_CSV);
            }}
            className="hmi-interactive inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-hmi-border bg-hmi-elevated px-3 text-xs font-bold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary"
          >
            <Sparkles className="h-3.5 w-3.5 text-hmi-accent" aria-hidden="true" />
            Cargar Ejemplo (5 QRs)
          </button>
        </div>

        {/* Mode Toggle + Upload CSV */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setInputMode('csv')}
            className={`hmi-interactive min-h-touch cursor-pointer rounded-hmi border text-xs font-bold sm:text-sm ${
              inputMode === 'csv'
                ? 'border-hmi-accent bg-hmi-accent text-white'
                : 'border-hmi-border bg-hmi-elevated text-hmi-secondary hover:border-hmi-focus'
            }`}
          >
            Formato CSV (Columnas)
          </button>
          <button
            type="button"
            onClick={() => setInputMode('lines')}
            className={`hmi-interactive min-h-touch cursor-pointer rounded-hmi border text-xs font-bold sm:text-sm ${
              inputMode === 'lines'
                ? 'border-hmi-accent bg-hmi-accent text-white'
                : 'border-hmi-border bg-hmi-elevated text-hmi-secondary hover:border-hmi-focus'
            }`}
          >
            Lista (1 QR por línea)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="hmi-interactive inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated px-4 text-xs font-bold text-hmi-primary hover:border-hmi-focus sm:text-sm"
          >
            <Upload className="h-4 w-4 text-hmi-accent" aria-hidden="true" />
            <span>Importar Archivo .CSV</span>
          </button>
          <input
            ref={fileInputRef}
            id="batch-csv-input"
            type="file"
            accept=".csv,text/csv,text/plain"
            className="hidden"
            onChange={(e) => {
              void handleCsvFileUpload(e.target.files?.[0]);
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
          />
          <span className="text-xs text-hmi-muted">
            Hereda el estilo activo del Editor (colores, esquinas, marco CTA y logo).
          </span>
        </div>

        <div>
          <label
            htmlFor="batch-raw-input"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
          >
            {inputMode === 'csv' ? 'Contenido CSV (coma, punto y coma o tab)' : 'Lista de contenidos (1 por línea)'}
          </label>
          <textarea
            id="batch-raw-input"
            rows={6}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            placeholder={
              inputMode === 'csv'
                ? 'nombre,contenido\nmesa-1,https://ejemplo.com/1\nmesa-2,https://ejemplo.com/2'
                : 'https://ejemplo.com/1\nhttps://ejemplo.com/2'
            }
            className="hmi-input resize-y font-mono text-xs"
          />
        </div>

        {/* Column Mapping & Output Options */}
        {headers.length > 0 && inputMode === 'csv' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="batch-col-content"
                className="mb-1 block text-xs font-semibold text-hmi-muted"
              >
                Columna de Contenido QR
              </label>
              <select
                id="batch-col-content"
                value={contentColIdx}
                onChange={(e) => setContentColIdx(Number(e.target.value))}
                className="hmi-input cursor-pointer text-sm"
              >
                {headers.map((h, idx) => (
                  <option key={`${h}-${idx}`} value={idx}>
                    {h} (Col {idx + 1})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="batch-col-filename"
                className="mb-1 block text-xs font-semibold text-hmi-muted"
              >
                Columna Nombre de Archivo
              </label>
              <select
                id="batch-col-filename"
                value={nameColIdx}
                onChange={(e) => setNameColIdx(Number(e.target.value))}
                className="hmi-input cursor-pointer text-sm"
              >
                <option value={-1}>Autonumerado (qr-001, qr-002...)</option>
                {headers.map((h, idx) => (
                  <option key={`fn-${h}-${idx}`} value={idx}>
                    {h} (Col {idx + 1})
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="batch-format"
              className="mb-1 block text-xs font-semibold text-hmi-muted"
            >
              Formato en ZIP
            </label>
            <select
              id="batch-format"
              value={batchFormat}
              onChange={(e) => setBatchFormat(e.target.value as BatchFormat)}
              className="hmi-input cursor-pointer text-sm"
            >
              <option value="png">PNG (Raster)</option>
              <option value="webp">WebP (Ligero)</option>
              <option value="svg">SVG (Vectorial)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="batch-resolution"
              className="mb-1 block text-xs font-semibold text-hmi-muted"
            >
              Resolución
            </label>
            <select
              id="batch-resolution"
              value={batchResolution}
              disabled={batchFormat === 'svg'}
              onChange={(e) => setBatchResolution(Number(e.target.value) as BatchResolution)}
              className="hmi-input cursor-pointer text-sm disabled:opacity-50"
            >
              <option value={512}>512 × 512 px</option>
              <option value={1024}>1024 × 1024 px</option>
              <option value={2048}>2048 × 2048 px</option>
            </select>
          </div>
        </div>

        <label className="flex min-h-touch cursor-pointer items-center gap-3 select-none">
          <input
            type="checkbox"
            checked={includeManifestCsv}
            onChange={(e) => setIncludeManifestCsv(e.target.checked)}
            className="h-5 w-5 cursor-pointer accent-indigo-600"
          />
          <span className="text-xs font-semibold text-hmi-secondary sm:text-sm">
            Incluir <code className="font-mono">resumen-lote.csv</code> con celdas neutralizadas contra CSV Injection
          </span>
        </label>
      </section>

      {/* Right Card: Sanitized Preview, AppSec Alerts & ZIP Worker Progress */}
      <section aria-label="Vista previa saneada y descarga ZIP" className="hmi-card space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-hmi-border pb-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-hmi-primary">
            <FileSpreadsheet className="h-5 w-5 text-hmi-info" aria-hidden="true" />
            Cola de Procesamiento
          </h2>
          <span className="rounded-full border border-hmi-border bg-hmi-elevated px-2.5 py-0.5 font-mono text-xs font-bold text-hmi-primary tabular-nums">
            {normalizedRows.length} QRs
          </span>
        </div>

        {formulaWarningsCount > 0 && (
          <div
            data-testid="batch-formula-warning"
            role="alert"
            className="flex items-start gap-2.5 rounded-hmi border border-hmi-warning/50 bg-amber-500/10 p-3 text-xs text-hmi-warning"
          >
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-bold">
                Protección AppSec Anti-CSV Injection Activa ({formulaWarningsCount} celda/s)
              </p>
              <p className="mt-0.5 leading-relaxed opacity-90">
                Se detectaron prefijos de fórmula (<code className="font-mono">= + - @</code>) o
                traversals en los nombres. Cada archivo ZIP se sanea eliminando rutas y prefijos
                peligrosos, y el resumen CSV neutraliza fórmulas automáticamente.
              </p>
            </div>
          </div>
        )}

        {normalizedRows.length > MAX_RECOMMENDED_ROWS && (
          <div className="flex items-start gap-2 rounded-hmi border border-hmi-warning/40 bg-amber-500/10 p-3 text-xs font-semibold text-hmi-warning">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Lote grande ({normalizedRows.length} ítems &gt; {MAX_RECOMMENDED_ROWS} recomendados).
              Puedes cancelar en cualquier momento si el dispositivo se ralentiza.
            </span>
          </div>
        )}

        {normalizedRows.length === 0 ? (
          <div className="rounded-hmi border border-dashed border-hmi-border bg-hmi-elevated/50 px-5 py-10 text-center text-xs text-hmi-muted">
            Importa un archivo <strong className="text-hmi-secondary">.csv</strong>, pega una lista
            o pulsa <strong className="text-hmi-secondary">Cargar Ejemplo (5 QRs)</strong> para
            previsualizar los nombres saneados antes de generar el ZIP.
          </div>
        ) : (
          <div className="max-h-64 overflow-auto rounded-hmi border border-hmi-border">
            <table
              data-testid="batch-preview-table"
              className="w-full border-collapse text-left text-xs"
            >
              <thead className="sticky top-0 bg-hmi-elevated text-hmi-muted">
                <tr>
                  <th className="border-b border-hmi-border px-3 py-2 font-bold">#</th>
                  <th className="border-b border-hmi-border px-3 py-2 font-bold">
                    Archivo ZIP (Saneado)
                  </th>
                  <th className="border-b border-hmi-border px-3 py-2 font-bold">Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hmi-border">
                {normalizedRows.slice(0, 50).map((row, idx) => (
                  <tr key={`${row.sanitizedFilename}-${idx}`} className="bg-hmi-surface">
                    <td className="px-3 py-2 font-mono text-hmi-muted tabular-nums">{idx + 1}</td>
                    <td className="px-3 py-2 font-mono font-semibold text-hmi-primary">
                      {row.sanitizedFilename}
                    </td>
                    <td className="max-w-[200px] truncate px-3 py-2 text-hmi-secondary">
                      {row.payload}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {normalizedRows.length > 50 && (
              <div className="border-t border-hmi-border bg-hmi-elevated px-3 py-1.5 text-center text-[11px] text-hmi-muted">
                Mostrando primeros 50 de {normalizedRows.length} registros.
              </div>
            )}
          </div>
        )}

        {skippedEmptyRows > 0 && (
          <p className="text-xs text-hmi-muted">
            Filas vacías omitidas automáticamente: {skippedEmptyRows}.
          </p>
        )}

        {/* Progress Bar */}
        {(isRunning || progressPct > 0) && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-hmi-secondary">
              <span>{progressLabel}</span>
              <span className="font-mono tabular-nums">{progressPct}%</span>
            </div>
            <div
              data-testid="batch-progress-bar"
              className="h-2.5 w-full overflow-hidden rounded-full bg-hmi-elevated"
            >
              <div
                className="h-full rounded-full bg-hmi-accent transition-transform duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Last Completed ZIP Feedback */}
        {lastZipResult && (
          <div
            data-testid="batch-result-status"
            data-file-count={lastZipResult.fileCount}
            data-zip-bytes={lastZipResult.bytes}
            className="flex items-center gap-2 rounded-hmi border border-hmi-success/40 bg-emerald-500/10 p-3 text-xs font-semibold text-hmi-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              ZIP descargado: <code className="font-mono">{lastZipResult.fileName}</code> (
              {lastZipResult.fileCount} QRs • {Math.round(lastZipResult.bytes / 1024)} KB)
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            id="btn-batch-generate"
            disabled={isRunning || normalizedRows.length === 0}
            onClick={() => void handleGenerateZip()}
            className="hmi-interactive inline-flex min-h-touch flex-1 cursor-pointer items-center justify-center gap-2 rounded-hmi bg-hmi-accent px-4 text-sm font-bold text-white hover:bg-hmi-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : (
              <Archive className="h-5 w-5" aria-hidden="true" />
            )}
            <span>Generar y Descargar .ZIP ({normalizedRows.length})</span>
          </button>

          {isRunning && (
            <button
              type="button"
              id="btn-batch-cancel"
              onClick={handleCancelJob}
              className="hmi-interactive inline-flex min-h-touch cursor-pointer items-center justify-center gap-1.5 rounded-hmi border border-hmi-error/50 bg-red-500/15 px-4 text-sm font-bold text-hmi-error"
            >
              <XCircle className="h-4 w-4" aria-hidden="true" />
              <span>Cancelar</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
