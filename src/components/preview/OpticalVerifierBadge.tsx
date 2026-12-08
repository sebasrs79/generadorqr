import { Activity, CheckCircle2, Loader2, XCircle } from 'lucide-react';
import { useQRStore } from '../../store/useQRStore';

export function OpticalVerifierBadge() {
  const verification = useQRStore((s) => s.opticalVerification);
  const stressTest = useQRStore((s) => s.stressTest);
  const requestStressTest = useQRStore((s) => s.requestStressTest);

  const isVerifying = verification.status === 'verifying' || verification.status === 'idle';
  const isVerified = verification.status === 'verified';

  return (
    <div className="space-y-2.5">
      {/* Real-time jsQR Worker Traffic Light */}
      <div
        data-testid="optical-verifier-badge"
        data-status={verification.status}
        role="status"
        aria-live="polite"
        className={`rounded-hmi border p-3 text-left text-xs ${
          isVerified
            ? 'border-hmi-success/40 bg-emerald-500/10 text-hmi-success'
            : verification.status === 'failed'
              ? 'border-hmi-error/50 bg-red-500/10 text-hmi-error'
              : 'border-hmi-border bg-hmi-elevated text-hmi-secondary'
        }`}
      >
        <div className="flex items-center justify-between gap-2 font-bold">
          <span className="inline-flex items-center gap-1.5">
            {isVerified && <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />}
            {verification.status === 'failed' && (
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {isVerifying && (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isVerified
                ? '✓ Decodificado y verificado'
                : verification.status === 'failed'
                  ? '✗ Fallo de lectura óptica'
                  : 'Verificando ópticamente (jsQR Worker)...'}
            </span>
          </span>
          {verification.durationMs !== null && (
            <span className="rounded-full bg-black/20 px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums">
              {verification.durationMs} ms
            </span>
          )}
        </div>

        <p className="mt-1 leading-relaxed opacity-90">
          {isVerified
            ? 'Decodificación real confirmada en segundo plano: el patrón coincide 100% con el payload.'
            : verification.status === 'failed'
              ? verification.errorMessage ??
                'El lector jsQR no logró decodificar este código. Corrige contraste, polaridad o tamaño del logo.'
              : 'Analizando matriz renderizada en Web Worker sin bloquear la interfaz.'}
        </p>

        {/* On-Demand Stress Test Button */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-2.5">
          <button
            type="button"
            id="btn-stress-test"
            disabled={isVerifying || stressTest.status === 'running'}
            onClick={requestStressTest}
            className="hmi-interactive inline-flex min-h-touch cursor-pointer items-center gap-2 rounded-lg border border-hmi-border bg-hmi-surface px-3.5 text-xs font-bold text-hmi-primary hover:border-hmi-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus disabled:cursor-not-allowed disabled:opacity-50"
          >
            {stressTest.status === 'running' ? (
              <Loader2 className="h-4 w-4 animate-spin text-hmi-accent" aria-hidden="true" />
            ) : (
              <Activity className="h-4 w-4 text-hmi-accent" aria-hidden="true" />
            )}
            <span>Test de Estrés (Blur + Contraste)</span>
          </button>

          {stressTest.status !== 'idle' && (
            <span
              data-testid="stress-test-result"
              data-status={stressTest.status}
              className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-bold ${
                stressTest.status === 'passed'
                  ? 'bg-emerald-500/20 text-hmi-success'
                  : stressTest.status === 'failed'
                    ? 'bg-red-500/20 text-hmi-error'
                    : 'bg-hmi-elevated text-hmi-muted'
              }`}
            >
              {stressTest.status === 'passed'
                ? 'Estrés: SUPERADO'
                : stressTest.status === 'failed'
                  ? 'Estrés: FALLO'
                  : 'Probando...'}
            </span>
          )}
        </div>

        {stressTest.message && stressTest.status !== 'idle' && (
          <p className="mt-1.5 text-[11px] font-medium text-hmi-secondary">{stressTest.message}</p>
        )}
      </div>
    </div>
  );
}
