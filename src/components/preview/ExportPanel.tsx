import { useState } from 'react';
import { BookmarkPlus, Code2, Copy, Download } from 'lucide-react';
import type { ExportFormat, ExportResolution } from '../../core/types';
import {
  archiveStateToHistory,
  copyQrPngToClipboard,
  exportQrAndDownload,
} from '../../services/exporter';
import { saveUiPreferences } from '../../services/storage';
import { useQRStore } from '../../store/useQRStore';

export function ExportPanel() {
  const project = useQRStore((s) => s.project);
  const exportFormat = useQRStore((s) => s.exportFormat);
  const exportResolution = useQRStore((s) => s.exportResolution);
  const setExportFormat = useQRStore((s) => s.setExportFormat);
  const setExportResolution = useQRStore((s) => s.setExportResolution);
  const setHistory = useQRStore((s) => s.setHistory);
  const showToast = useQRStore((s) => s.showToast);

  const [busy, setBusy] = useState(false);

  const handleSaveToHistory = async () => {
    setBusy(true);
    try {
      const updated = await archiveStateToHistory(project);
      setHistory(updated);
      showToast('Configuración guardada en el historial local (IndexedDB).', 'success');
    } catch {
      showToast('No se pudo guardar en el historial local.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async (formatOverride?: ExportFormat) => {
    const fmt = formatOverride ?? exportFormat;
    setBusy(true);
    try {
      const { fallbackBgApplied } = await exportQrAndDownload(project, fmt, exportResolution);
      const updated = await archiveStateToHistory(project);
      setHistory(updated);
      if (fallbackBgApplied) {
        showToast(
          'JPEG no soporta transparencia: se aplicó fondo blanco (#FFFFFF) y se descargó el archivo.',
          'warning',
        );
      } else {
        showToast(`Código QR exportado en ${fmt.toUpperCase()} (${exportResolution}px).`, 'success');
      }
    } catch {
      showToast('Error al exportar el código QR.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    setBusy(true);
    try {
      const result = await copyQrPngToClipboard(project);
      if (result === 'unsupported') {
        showToast('Tu navegador no soporta copiado directo de imágenes al portapapeles.', 'warning');
      } else {
        const updated = await archiveStateToHistory(project);
        setHistory(updated);
        showToast('Código QR copiado al portapapeles en PNG (1024 px).', 'success');
      }
    } catch {
      showToast('No se pudo copiar: verifica los permisos del portapapeles.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 border-t border-hmi-border pt-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label
            htmlFor="export-format"
            className="mb-1 block text-xs font-semibold text-hmi-muted"
          >
            Formato
          </label>
          <select
            id="export-format"
            value={exportFormat}
            onChange={(e) => {
              const next = e.target.value as ExportFormat;
              setExportFormat(next);
              void saveUiPreferences({ lastExportFormat: next });
            }}
            className="hmi-input cursor-pointer text-sm"
          >
            <option value="png">PNG (Alta Definición)</option>
            <option value="webp">WebP (Optimizado)</option>
            <option value="jpeg">JPEG (Estándar)</option>
            <option value="svg">SVG (Vectorial)</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="export-resolution"
            className="mb-1 block text-xs font-semibold text-hmi-muted"
          >
            Resolución Export
          </label>
          <select
            id="export-resolution"
            value={exportResolution}
            disabled={exportFormat === 'svg'}
            onChange={(e) => {
              const next = Number(e.target.value) as ExportResolution;
              setExportResolution(next);
              void saveUiPreferences({ lastExportRes: next });
            }}
            className="hmi-input cursor-pointer text-sm disabled:opacity-50"
          >
            <option value={512}>512 × 512 px</option>
            <option value={1024}>1024 × 1024 px</option>
            <option value={2048}>2048 × 2048 px</option>
            <option value={4096}>4096 × 4096 px</option>
          </select>
        </div>
      </div>

      <button
        type="button"
        id="btn-download-main"
        disabled={busy}
        onClick={() => void handleDownload()}
        className="hmi-interactive inline-flex min-h-touch w-full cursor-pointer items-center justify-center gap-2 rounded-hmi bg-hmi-accent px-4 text-sm font-bold text-white hover:bg-hmi-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus disabled:opacity-60"
      >
        <Download className="h-5 w-5" aria-hidden="true" />
        <span>Descargar Código QR</span>
      </button>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          id="btn-copy-clipboard"
          disabled={busy}
          onClick={() => void handleCopy()}
          className="hmi-interactive inline-flex min-h-touch cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated px-3 text-xs font-bold text-hmi-primary hover:border-hmi-focus sm:text-sm"
        >
          <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Copiar PNG</span>
        </button>

        <button
          type="button"
          id="btn-quick-svg"
          disabled={busy}
          onClick={() => void handleDownload('svg')}
          className="hmi-interactive inline-flex min-h-touch cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated px-3 text-xs font-bold text-hmi-primary hover:border-hmi-focus sm:text-sm"
        >
          <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>SVG Directo</span>
        </button>
      </div>

      <button
        type="button"
        id="btn-save-history"
        disabled={busy}
        onClick={() => void handleSaveToHistory()}
        className="hmi-interactive inline-flex min-h-touch w-full cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-base px-4 text-sm font-semibold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary"
      >
        <BookmarkPlus className="h-4 w-4" aria-hidden="true" />
        <span>Guardar Snapshot en Historial</span>
      </button>
    </div>
  );
}
