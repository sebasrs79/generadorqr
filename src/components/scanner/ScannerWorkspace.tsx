import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRightCircle,
  Camera,
  CameraOff,
  CheckCircle2,
  ClipboardPaste,
  Copy,
  ExternalLink,
  ScanLine,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import type { PayloadTabId, ScanInspectionResult } from '../../core/types';
import {
  decodeQrFromImageBlob,
  extractImageFileFromClipboard,
  startCameraQrScanner,
  type CameraScannerHandle,
} from '../../services/scanner';
import { useQRStore } from '../../store/useQRStore';

const TAB_LABELS: Record<PayloadTabId, string> = {
  url: 'URL / Texto',
  wifi: 'Red Wi-Fi',
  whatsapp: 'WhatsApp',
  vcard: 'Contacto vCard 3.0',
  bank: 'Banco Argentina (CBU/Alias)',
  calendar: 'Evento de Calendario',
  geo: 'Geolocalización',
  comms: 'Email / SMS / Teléfono',
};

export function ScannerWorkspace() {
  const setActiveTab = useQRStore((s) => s.setActiveTab);
  const updateTabData = useQRStore((s) => s.updateTabData);
  const setActiveView = useQRStore((s) => s.setActiveView);
  const showToast = useQRStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraHandleRef = useRef<CameraScannerHandle | null>(null);

  const [dragging, setDragging] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [result, setResult] = useState<ScanInspectionResult | null>(null);
  const [processing, setProcessing] = useState(false);

  const stopCamera = () => {
    cameraHandleRef.current?.stop();
    cameraHandleRef.current = null;
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      cameraHandleRef.current?.stop();
      cameraHandleRef.current = null;
    };
  }, []);

  const processBlob = async (blob: Blob, source: 'file' | 'clipboard') => {
    setProcessing(true);
    setScanError(null);
    const decoded = await decodeQrFromImageBlob(blob, source);
    setProcessing(false);
    if (!decoded.ok) {
      setScanError(decoded.error);
      showToast(decoded.error, 'warning');
      return;
    }
    setResult(decoded.result);
    if (decoded.result.riskLevel === 'danger') {
      showToast('Alerta de seguridad: esquema potencialmente peligroso bloqueado.', 'error');
    } else {
      showToast('Código QR decodificado correctamente.', 'success');
    }
  };

  // Global Ctrl+V clipboard image paste listener while Scanner view is active
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const file = extractImageFileFromClipboard(event);
      if (!file) return;
      event.preventDefault();
      void processBlob(file, 'clipboard');
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleCamera = async () => {
    if (cameraActive) {
      stopCamera();
      return;
    }
    setCameraError(null);
    setScanError(null);
    setCameraActive(true);

    // Wait one frame for video element to mount
    window.requestAnimationFrame(() => {
      void (async () => {
        const videoEl = videoRef.current;
        if (!videoEl) {
          setCameraActive(false);
          return;
        }
        const handle = await startCameraQrScanner(
          videoEl,
          (scanned) => {
            cameraHandleRef.current = null;
            setCameraActive(false);
            setResult(scanned);
            showToast(
              scanned.riskLevel === 'danger'
                ? 'Alerta de seguridad: esquema peligroso detectado en cámara.'
                : 'QR escaneado desde cámara web.',
              scanned.riskLevel === 'danger' ? 'error' : 'success',
            );
          },
          (errMsg) => {
            cameraHandleRef.current = null;
            setCameraActive(false);
            setCameraError(errMsg);
            showToast(errMsg, 'warning');
          },
        );
        cameraHandleRef.current = handle;
      })();
    });
  };

  const handleCopyRaw = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.rawText);
      showToast('Contenido crudo copiado al portapapeles.', 'success');
    } catch {
      showToast('No se pudo copiar el texto al portapapeles.', 'error');
    }
  };

  const handleImportToEditor = () => {
    if (!result) return;
    const tab = result.detectedTab;
    const fields = result.parsedFields;

    if (tab === 'url' && fields.url) updateTabData('url', fields.url);
    else if (tab === 'wifi' && fields.wifi) updateTabData('wifi', fields.wifi);
    else if (tab === 'whatsapp' && fields.whatsapp) updateTabData('whatsapp', fields.whatsapp);
    else if (tab === 'vcard' && fields.vcard) updateTabData('vcard', fields.vcard);
    else if (tab === 'bank' && fields.bank) updateTabData('bank', fields.bank);
    else if (tab === 'calendar' && fields.calendar) updateTabData('calendar', fields.calendar);
    else if (tab === 'geo' && fields.geo) updateTabData('geo', fields.geo);
    else if (tab === 'comms' && fields.comms) updateTabData('comms', fields.comms);

    setActiveTab(tab);
    setActiveView('editor');
    showToast(
      result.riskLevel === 'danger'
        ? 'Importado como texto plano al Editor. Revisa y limpia el contenido antes de distribuir.'
        : `Contenido importado al Editor (${TAB_LABELS[tab]}).`,
      result.riskLevel === 'danger' ? 'warning' : 'success',
    );
  };

  const isSafeExternalLink =
    result !== null &&
    result.riskLevel !== 'danger' &&
    (result.scheme === 'https' || result.scheme === 'http');

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
      {/* Left Card: Capture Channels (File, Ctrl+V, Camera) */}
      <section aria-label="Captura de código QR" className="hmi-card space-y-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hmi-border pb-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-hmi-primary">
            <ScanLine className="h-5 w-5 text-hmi-accent" aria-hidden="true" />
            Escanear / Clonar Código QR
          </h2>
          <span className="inline-flex items-center gap-1 rounded-full border border-hmi-border bg-hmi-elevated px-2.5 py-0.5 text-xs font-semibold text-hmi-muted">
            <ClipboardPaste className="h-3.5 w-3.5" aria-hidden="true" />
            Soporta Ctrl+V
          </span>
        </div>

        {/* Drag & Drop + File Input */}
        <div
          onDragEnter={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) void processBlob(file, 'file');
          }}
          className={`relative rounded-hmi border-2 border-dashed p-6 text-center transition-colors ${
            dragging
              ? 'border-hmi-accent bg-indigo-500/10'
              : 'border-hmi-border bg-hmi-elevated hover:border-hmi-focus'
          }`}
        >
          <input
            ref={fileInputRef}
            id="scanner-file-input"
            type="file"
            aria-label="Subir imagen de código QR para inspeccionar"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processBlob(file, 'file');
              if (fileInputRef.current) fileInputRef.current.value = '';
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
          <Upload className="mx-auto mb-2 h-8 w-8 text-hmi-accent" aria-hidden="true" />
          <p className="text-sm font-bold text-hmi-primary">
            {processing
              ? 'Decodificando imagen con jsQR...'
              : 'Arrastra una imagen QR, haz clic o pega con Ctrl+V'}
          </p>
          <p className="mt-1 text-xs text-hmi-muted">
            Procesamiento 100% local sin subida a servidores. PNG, JPG, WebP, SVG.
          </p>
        </div>

        {/* Live Camera Toggle */}
        <div className="space-y-3 border-t border-hmi-border pt-4">
          <button
            type="button"
            id="btn-toggle-camera"
            onClick={() => void handleToggleCamera()}
            className={`hmi-interactive inline-flex min-h-touch w-full cursor-pointer items-center justify-center gap-2 rounded-hmi border px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus ${
              cameraActive
                ? 'border-hmi-error/50 bg-red-500/15 text-hmi-error'
                : 'border-hmi-border bg-hmi-elevated text-hmi-primary hover:border-hmi-focus'
            }`}
          >
            {cameraActive ? (
              <>
                <CameraOff className="h-5 w-5" aria-hidden="true" />
                <span>Detener Cámara Web</span>
              </>
            ) : (
              <>
                <Camera className="h-5 w-5 text-hmi-accent" aria-hidden="true" />
                <span>Escanear con Cámara Web</span>
              </>
            )}
          </button>

          {cameraActive && (
            <div className="relative overflow-hidden rounded-hmi border border-hmi-border bg-black">
              <video
                ref={videoRef}
                muted
                playsInline
                className="aspect-video w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="h-44 w-44 rounded-hmi border-2 border-hmi-accent/90" />
              </div>
            </div>
          )}

          {cameraError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-hmi border border-hmi-warning/40 bg-amber-500/10 p-3 text-xs font-semibold text-hmi-warning"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{cameraError}</span>
            </div>
          )}

          {scanError && (
            <div
              data-testid="scanner-error-alert"
              role="alert"
              className="flex items-start gap-2 rounded-hmi border border-hmi-error/40 bg-red-500/10 p-3 text-xs font-semibold text-hmi-error"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{scanError}</span>
            </div>
          )}
        </div>
      </section>

      {/* Right Card: Safe AppSec Inspector & Cloner */}
      <section aria-label="Inspector seguro de contenido escaneado" className="hmi-card space-y-4 p-4 sm:p-5">
        <div className="flex items-center justify-between border-b border-hmi-border pb-3">
          <h2 className="text-base font-bold text-hmi-primary">
            Inspector de Payload (Modo Seguro)
          </h2>
          {result && (
            <span
              data-testid="scan-detected-type"
              className="rounded-full border border-hmi-border bg-hmi-elevated px-2.5 py-0.5 text-xs font-bold text-hmi-info"
            >
              {TAB_LABELS[result.detectedTab]}
            </span>
          )}
        </div>

        {!result ? (
          <div className="rounded-hmi border border-dashed border-hmi-border bg-hmi-elevated/50 px-5 py-12 text-center">
            <ScanLine className="mx-auto h-9 w-9 text-hmi-muted" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-hmi-secondary">
              Esperando código QR para inspeccionar
            </p>
            <p className="mt-1 text-xs text-hmi-muted">
              Todo contenido escaneado se analiza de forma pasiva y se muestra como texto plano
              escapado sin ejecutar scripts ni redirecciones automáticas.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Security Risk Banner */}
            <div
              data-testid="scan-risk-banner"
              data-risk={result.riskLevel}
              role={result.riskLevel === 'danger' ? 'alert' : 'status'}
              className={`flex items-start gap-2.5 rounded-hmi border p-3.5 text-xs ${
                result.riskLevel === 'danger'
                  ? 'border-hmi-error/60 bg-red-500/15 text-hmi-error'
                  : result.riskLevel === 'caution'
                    ? 'border-hmi-warning/50 bg-amber-500/10 text-hmi-warning'
                    : 'border-hmi-success/40 bg-emerald-500/10 text-hmi-success'
              }`}
            >
              {result.riskLevel === 'danger' && (
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              {result.riskLevel === 'caution' && (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              {result.riskLevel === 'safe' && (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              )}
              <div>
                <p className="font-bold">
                  {result.riskLevel === 'danger'
                    ? 'Bloqueo de Seguridad AppSec — Esquema Peligroso'
                    : result.riskLevel === 'caution'
                      ? 'Precaución — Revisa el contenido antes de usar'
                      : 'Contenido verificado como texto / esquema estándar'}
                </p>
                <p className="mt-0.5 leading-relaxed opacity-90">
                  {result.riskReason ??
                    `Esquema detectado: ${result.scheme ?? 'texto'}. Capturado vía ${result.source}.`}
                </p>
              </div>
            </div>

            {/* Strictly Escaped Raw Output (Zero dangerouslySetInnerHTML) */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-hmi-muted">
                <span>Contenido Crudo Decodificado (Texto Plano Seguro)</span>
                <span className="font-mono tabular-nums">{result.rawText.length} chars</span>
              </div>
              <pre
                data-testid="scan-raw-output"
                className="max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-hmi border border-hmi-border bg-hmi-base p-3.5 font-mono text-xs leading-relaxed text-hmi-primary"
              >
                {result.rawText}
              </pre>
            </div>

            {/* Safe Actions */}
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                id="btn-import-to-editor"
                onClick={handleImportToEditor}
                className="hmi-interactive inline-flex min-h-touch flex-1 cursor-pointer items-center justify-center gap-2 rounded-hmi bg-hmi-accent px-4 text-sm font-bold text-white hover:bg-hmi-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
              >
                <ArrowRightCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Importar al Editor</span>
              </button>

              <button
                type="button"
                id="btn-copy-scanned"
                onClick={() => void handleCopyRaw()}
                className="hmi-interactive inline-flex min-h-touch cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated px-4 text-sm font-bold text-hmi-primary hover:border-hmi-focus"
              >
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Copiar</span>
              </button>
            </div>

            {isSafeExternalLink && (
              <a
                href={result.rawText.trim()}
                target="_blank"
                rel="noopener noreferrer nofollow"
                data-testid="scan-safe-external-link"
                className="hmi-interactive inline-flex min-h-touch w-full items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated px-4 text-xs font-bold text-hmi-info hover:border-hmi-info"
              >
                <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Abrir enlace en nueva pestaña (bajo tu confirmación)</span>
              </a>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
