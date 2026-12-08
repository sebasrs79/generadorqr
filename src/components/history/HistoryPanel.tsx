import { useEffect, useMemo, useRef } from 'react';
import { Clock, Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { HistoryRecord } from '../../core/types';
import { triggerBrowserDownload } from '../../services/exporter';
import {
  clearHistoryRecords,
  deleteHistoryRecord,
  hydrateLogoFromStorage,
  parseConfigFromJson,
  saveCustomPresets,
  serializeConfigToJson,
} from '../../services/storage';
import { useQRStore } from '../../store/useQRStore';

function HistoryThumbnail({ blob }: { blob: Blob | null }) {
  const objectUrl = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);

  useEffect(() => {
    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [objectUrl]);

  if (!objectUrl) {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-hmi-border bg-hmi-base font-mono text-[10px] font-bold text-hmi-muted">
        QR
      </div>
    );
  }

  return (
    <img
      src={objectUrl}
      alt="Miniatura QR"
      className="h-11 w-11 shrink-0 rounded-lg border border-hmi-border bg-white object-contain p-0.5"
    />
  );
}

export function HistoryPanel() {
  const history = useQRStore((s) => s.history);
  const project = useQRStore((s) => s.project);
  const customPresets = useQRStore((s) => s.customPresets);
  const setHistory = useQRStore((s) => s.setHistory);
  const setCustomPresets = useQRStore((s) => s.setCustomPresets);
  const loadProjectState = useQRStore((s) => s.loadProjectState);
  const showToast = useQRStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleRestore = async (record: HistoryRecord) => {
    try {
      const hydrated = await hydrateLogoFromStorage(record.state);
      loadProjectState(hydrated);
      showToast(`Restaurado: ${record.title}`, 'success');
    } catch {
      showToast('Error al restaurar el registro del historial.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    const next = await deleteHistoryRecord(id);
    setHistory(next);
    showToast('Registro eliminado del historial.', 'info');
  };

  const handleClear = async () => {
    const next = await clearHistoryRecords();
    setHistory(next);
    showToast('Historial IndexedDB limpiado.', 'info');
  };

  const handleExportJson = () => {
    const json = serializeConfigToJson(project, customPresets);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    triggerBrowserDownload(blob, `generador-qr-config-v3-${Date.now()}.json`);
    showToast('Configuración exportada en formato .json', 'success');
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseConfigFromJson(text);
      if (!parsed.ok) {
        showToast(parsed.error, 'error');
        return;
      }
      loadProjectState(parsed.state);
      if (parsed.customPresets.length > 0) {
        const merged = [...parsed.customPresets, ...customPresets];
        const saved = await saveCustomPresets(merged);
        setCustomPresets(saved);
      }
      showToast('Configuración .json importada y aplicada correctamente.', 'success');
    } catch {
      showToast('No se pudo leer el archivo .json seleccionado.', 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <section aria-label="Historial persistente y configuración JSON" className="hmi-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hmi-border pb-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-hmi-primary">
          <Clock className="h-4 w-4 text-hmi-accent" aria-hidden="true" />
          Historial Local (IndexedDB)
          <span className="rounded-full bg-hmi-elevated px-2 py-0.5 font-mono text-xs text-hmi-muted tabular-nums">
            {history.length}
          </span>
        </h3>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            id="btn-export-json"
            onClick={handleExportJson}
            className="hmi-interactive inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-hmi-border bg-hmi-elevated px-2.5 text-xs font-semibold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Exportar JSON
          </button>

          <button
            type="button"
            id="btn-import-json"
            onClick={() => fileInputRef.current?.click()}
            className="hmi-interactive inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-hmi-border bg-hmi-elevated px-2.5 text-xs font-semibold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary"
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Importar JSON
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => void handleImportJson(e.target.files?.[0])}
          />

          {history.length > 0 && (
            <button
              type="button"
              id="btn-clear-history"
              onClick={() => void handleClear()}
              className="hmi-interactive inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-hmi-error/40 bg-red-500/10 px-2.5 text-xs font-semibold text-hmi-error hover:bg-red-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Limpiar
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-hmi border border-dashed border-hmi-border bg-hmi-elevated/50 px-4 py-6 text-center text-xs text-hmi-muted">
          No hay generaciones guardadas todavía. Al descargar, copiar o pulsar{' '}
          <strong className="text-hmi-secondary">Guardar Snapshot</strong>, cada QR se almacena en
          IndexedDB con su miniatura y estado completo.
        </div>
      ) : (
        <ul
          data-testid="history-list"
          className="max-h-72 space-y-2 overflow-y-auto pr-1"
        >
          {history.map((item) => (
            <li
              key={item.id}
              data-testid={`history-item-${item.type}`}
              className="flex items-center justify-between gap-3 rounded-hmi border border-hmi-border bg-hmi-elevated p-2.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <HistoryThumbnail blob={item.thumbnailBlob} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-hmi-primary">{item.title}</p>
                  <p className="font-mono text-[11px] uppercase text-hmi-muted tabular-nums">
                    {item.type} •{' '}
                    {new Date(item.createdAt).toLocaleString('es-AR', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void handleRestore(item)}
                  aria-label={`Restaurar ${item.title}`}
                  className="hmi-interactive inline-flex min-h-[40px] cursor-pointer items-center gap-1 rounded-lg border border-hmi-border bg-hmi-surface px-3 text-xs font-bold text-hmi-primary hover:border-hmi-focus"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Restaurar
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(item.id)}
                  aria-label={`Eliminar ${item.title}`}
                  className="hmi-interactive inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-hmi-border bg-hmi-surface text-hmi-muted hover:border-hmi-error/50 hover:text-hmi-error"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
