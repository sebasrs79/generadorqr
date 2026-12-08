import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useQRStore } from '../../store/useQRStore';

export function ToastHost() {
  const toast = useQRStore((s) => s.toast);
  const dismissToast = useQRStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => dismissToast(), 3400);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  if (!toast) return null;

  const borderClass =
    toast.severity === 'success'
      ? 'border-hmi-success/50'
      : toast.severity === 'error'
        ? 'border-hmi-error/50'
        : toast.severity === 'warning'
          ? 'border-hmi-warning/50'
          : 'border-hmi-info/50';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 left-1/2 z-50 w-[calc(100%-24px)] max-w-md -translate-x-1/2 lg:bottom-6"
    >
      <div
        className={`flex items-center justify-between gap-3 rounded-hmi border bg-hmi-surface px-4 py-3 text-sm font-semibold text-hmi-primary shadow-lg ${borderClass}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {toast.severity === 'success' && (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-hmi-success" aria-hidden="true" />
          )}
          {toast.severity === 'error' && (
            <XCircle className="h-5 w-5 shrink-0 text-hmi-error" aria-hidden="true" />
          )}
          {toast.severity === 'warning' && (
            <AlertTriangle className="h-5 w-5 shrink-0 text-hmi-warning" aria-hidden="true" />
          )}
          {toast.severity === 'info' && (
            <Info className="h-5 w-5 shrink-0 text-hmi-info" aria-hidden="true" />
          )}
          <span className="break-words">{toast.text}</span>
        </div>
        <button
          type="button"
          onClick={dismissToast}
          aria-label="Cerrar notificación"
          className="hmi-interactive inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-hmi-muted hover:bg-hmi-elevated hover:text-hmi-primary"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
