import { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  Code2,
  Copy,
  Download,
  FileText,
  Printer,
  Share2,
} from 'lucide-react';
import type { ExportFormat, ExportResolution } from '../../core/types';
import {
  archiveStateToHistory,
  buildPdfIndividualBlob,
  buildPdfPosterBlob,
  buildPdfStickersBlob,
  copyQrPngToClipboard,
  derivePosterDefaults,
  exportQrAndDownload,
  shareQrImage,
  triggerBrowserDownload,
} from '../../services/exporter';
import { saveUiPreferences } from '../../services/storage';
import { useQRStore } from '../../store/useQRStore';

type PdfMode = 'individual' | 'poster' | 'stickers';

export function ExportPanel() {
  const project = useQRStore((s) => s.project);
  const exportFormat = useQRStore((s) => s.exportFormat);
  const exportResolution = useQRStore((s) => s.exportResolution);
  const setExportFormat = useQRStore((s) => s.setExportFormat);
  const setExportResolution = useQRStore((s) => s.setExportResolution);
  const setHistory = useQRStore((s) => s.setHistory);
  const showToast = useQRStore((s) => s.showToast);

  const [busy, setBusy] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [pdfMode, setPdfMode] = useState<PdfMode>('poster');
  const [pdfSizeMm, setPdfSizeMm] = useState(50);
  const [pdfMarginMm, setPdfMarginMm] = useState(5);
  const [posterPaper, setPosterPaper] = useState<'a5' | 'a4'>('a5');
  const [customPosterTitle, setCustomPosterTitle] = useState('');
  const [stickerCols, setStickerCols] = useState(3);
  const [stickerRows, setStickerRows] = useState(4);
  const [showCutGuides, setShowCutGuides] = useState(true);
  const [lastPdfInfo, setLastPdfInfo] = useState<{
    mode: PdfMode;
    bytes: number;
    fileName: string;
  } | null>(null);

  const posterDefaults = useMemo(() => derivePosterDefaults(project), [project]);
  const canWebShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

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

  const handleShare = async () => {
    setBusy(true);
    try {
      const outcome = await shareQrImage(project);
      if (outcome === 'shared') {
        showToast('Código QR compartido correctamente.', 'success');
      } else if (outcome === 'unsupported') {
        showToast(
          'Web Share API con archivos no soportada en este navegador. Usa Copiar o Descargar.',
          'info',
        );
      }
    } finally {
      setBusy(false);
    }
  };

  const handleExportPdf = async () => {
    setBusy(true);
    try {
      let blob: Blob;
      let fileName: string;
      const stamp = Date.now();

      if (pdfMode === 'individual') {
        blob = await buildPdfIndividualBlob(project, {
          sizeMm: pdfSizeMm,
          marginMm: pdfMarginMm,
        });
        fileName = `qr-individual-${pdfSizeMm}mm-${stamp}.pdf`;
      } else if (pdfMode === 'poster') {
        blob = await buildPdfPosterBlob(project, {
          paper: posterPaper,
          title: customPosterTitle.trim() || posterDefaults.title,
          subtitleLines: posterDefaults.lines,
        });
        fileName = `qr-cartel-${posterPaper.toUpperCase()}-${stamp}.pdf`;
      } else {
        blob = await buildPdfStickersBlob(project, {
          cols: stickerCols,
          rows: stickerRows,
          marginMm: 10,
          showCutGuides,
        });
        fileName = `qr-stickers-${stickerCols}x${stickerRows}-A4-${stamp}.pdf`;
      }

      triggerBrowserDownload(blob, fileName);
      setLastPdfInfo({ mode: pdfMode, bytes: blob.size, fileName });
      const updated = await archiveStateToHistory(project);
      setHistory(updated);
      showToast(
        `PDF vectorial exportado (${Math.round(blob.size / 1024)} KB): ${fileName}`,
        'success',
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al generar el PDF vectorial.',
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 border-t border-hmi-border pt-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="export-format" className="mb-1 block text-xs font-semibold text-hmi-muted">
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
        <span>Descargar Código QR (Ctrl+S)</span>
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

      {/* Vector PDF Print Studio Accordion */}
      <div className="overflow-hidden rounded-hmi border border-hmi-border bg-hmi-elevated">
        <button
          type="button"
          id="btn-toggle-pdf-studio"
          aria-expanded={pdfOpen}
          onClick={() => setPdfOpen((o) => !o)}
          className="flex min-h-touch w-full cursor-pointer items-center justify-between px-3.5 text-left text-xs font-bold text-hmi-primary hover:bg-hmi-subtle sm:text-sm"
        >
          <span className="flex items-center gap-2">
            <Printer className="h-4 w-4 text-hmi-info" aria-hidden="true" />
            Imprenta PDF Vectorial (mm / A5 / A4)
          </span>
          <ChevronDown
            className={`h-4 w-4 text-hmi-muted transition-transform duration-150 ${
              pdfOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {pdfOpen && (
          <div className="space-y-3 border-t border-hmi-border bg-hmi-surface p-3.5">
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'individual', label: 'Individual mm' },
                  { id: 'poster', label: 'Cartel A5/A4' },
                  { id: 'stickers', label: 'Stickers A4' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`pdf-mode-${m.id}`}
                  onClick={() => setPdfMode(m.id)}
                  className={`hmi-interactive min-h-[42px] cursor-pointer rounded-lg border px-2 text-xs font-bold ${
                    pdfMode === m.id
                      ? 'border-hmi-accent bg-hmi-accent text-white'
                      : 'border-hmi-border bg-hmi-elevated text-hmi-secondary hover:border-hmi-focus'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {pdfMode === 'individual' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="pdf-size-mm"
                    className="mb-1 block text-xs font-semibold text-hmi-muted"
                  >
                    Ancho QR (mm)
                  </label>
                  <input
                    id="pdf-size-mm"
                    type="number"
                    min={20}
                    max={200}
                    value={pdfSizeMm}
                    onChange={(e) => setPdfSizeMm(Number(e.target.value) || 50)}
                    className="hmi-input font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pdf-margin-mm"
                    className="mb-1 block text-xs font-semibold text-hmi-muted"
                  >
                    Margen (mm)
                  </label>
                  <input
                    id="pdf-margin-mm"
                    type="number"
                    min={2}
                    max={20}
                    value={pdfMarginMm}
                    onChange={(e) => setPdfMarginMm(Number(e.target.value) || 5)}
                    className="hmi-input font-mono tabular-nums"
                  />
                </div>
              </div>
            )}

            {pdfMode === 'poster' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  {(['a5', 'a4'] as const).map((paper) => (
                    <button
                      key={paper}
                      type="button"
                      onClick={() => setPosterPaper(paper)}
                      className={`hmi-interactive min-h-[40px] cursor-pointer rounded-lg border text-xs font-bold uppercase ${
                        posterPaper === paper
                          ? 'border-hmi-info bg-sky-500/15 text-hmi-info'
                          : 'border-hmi-border bg-hmi-elevated text-hmi-secondary'
                      }`}
                    >
                      Hoja {paper.toUpperCase()}
                    </button>
                  ))}
                </div>
                <div>
                  <label
                    htmlFor="input-pdf-poster-title"
                    className="mb-1 block text-xs font-semibold text-hmi-muted"
                  >
                    Título del Cartel
                  </label>
                  <input
                    id="input-pdf-poster-title"
                    type="text"
                    maxLength={48}
                    value={customPosterTitle}
                    onChange={(e) => setCustomPosterTitle(e.target.value)}
                    placeholder={posterDefaults.title}
                    className="hmi-input text-xs font-bold"
                  />
                </div>
              </div>
            )}

            {pdfMode === 'stickers' && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="pdf-sticker-cols"
                      className="mb-1 block text-xs font-semibold text-hmi-muted"
                    >
                      Columnas (2–6)
                    </label>
                    <input
                      id="pdf-sticker-cols"
                      type="number"
                      min={2}
                      max={6}
                      value={stickerCols}
                      onChange={(e) => setStickerCols(Number(e.target.value) || 3)}
                      className="hmi-input font-mono tabular-nums"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pdf-sticker-rows"
                      className="mb-1 block text-xs font-semibold text-hmi-muted"
                    >
                      Filas (2–8)
                    </label>
                    <input
                      id="pdf-sticker-rows"
                      type="number"
                      min={2}
                      max={8}
                      value={stickerRows}
                      onChange={(e) => setStickerRows(Number(e.target.value) || 4)}
                      className="hmi-input font-mono tabular-nums"
                    />
                  </div>
                </div>

                <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 text-xs font-semibold text-hmi-secondary">
                  <input
                    type="checkbox"
                    checked={showCutGuides}
                    onChange={(e) => setShowCutGuides(e.target.checked)}
                    className="h-4 w-4 cursor-pointer accent-indigo-600"
                  />
                  <span>Incluir líneas guía de corte punteadas</span>
                </label>
              </div>
            )}

            <button
              type="button"
              id="btn-export-pdf"
              disabled={busy}
              onClick={() => void handleExportPdf()}
              className="hmi-interactive inline-flex min-h-touch w-full cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-info/50 bg-sky-500/15 px-4 text-xs font-bold text-hmi-info hover:bg-sky-500/25 sm:text-sm"
            >
              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Exportar PDF Vectorial</span>
            </button>

            {lastPdfInfo && (
              <div
                data-testid="pdf-last-result"
                data-pdf-mode={lastPdfInfo.mode}
                data-pdf-bytes={lastPdfInfo.bytes}
                className="flex items-center gap-1.5 text-[11px] font-semibold text-hmi-success"
              >
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {lastPdfInfo.fileName} ({Math.round(lastPdfInfo.bytes / 1024)} KB)
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Snapshot + Web Share */}
      <div className={`grid gap-2.5 ${canWebShare ? 'grid-cols-2' : 'grid-cols-1'}`}>
        <button
          type="button"
          id="btn-save-history"
          disabled={busy}
          onClick={() => void handleSaveToHistory()}
          className="hmi-interactive inline-flex min-h-touch w-full cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-base px-3 text-xs font-semibold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary sm:text-sm"
        >
          <BookmarkPlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Guardar Snapshot</span>
        </button>

        {canWebShare && (
          <button
            type="button"
            id="btn-web-share"
            disabled={busy}
            onClick={() => void handleShare()}
            className="hmi-interactive inline-flex min-h-touch w-full cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-base px-3 text-xs font-semibold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary sm:text-sm"
          >
            <Share2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Compartir</span>
          </button>
        )}
      </div>
    </div>
  );
}
