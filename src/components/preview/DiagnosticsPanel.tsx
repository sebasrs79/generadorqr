import { useMemo } from 'react';
import { AlertTriangle, CheckCircle2, Ruler, ShieldAlert } from 'lucide-react';
import { evaluateQrDiagnostics } from '../../core/standards';
import { useQRStore } from '../../store/useQRStore';
import { OpticalVerifierBadge } from './OpticalVerifierBadge';

export function DiagnosticsPanel() {
  const project = useQRStore((s) => s.project);
  const diag = useMemo(() => evaluateQrDiagnostics(project), [project]);

  return (
    <div className="space-y-3">
      {/* Core ISO/IEC 18004 Metrics Strip */}
      <div className="grid grid-cols-3 gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated p-3 text-center">
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-hmi-muted">
            Quiet Zone
          </div>
          <div
            data-testid="metric-quiet-zone"
            className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
              diag.quietZoneModules >= 4 ? 'text-hmi-primary' : 'text-hmi-warning'
            }`}
          >
            {diag.quietZoneModules >= 4
              ? `≥ 4 mod (${diag.quietZonePxAt400}px)`
              : '0 mod (Riesgo)'}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-hmi-muted">
            Matriz / ECC
          </div>
          <div
            data-testid="metric-ecc"
            className="mt-0.5 font-mono text-sm font-bold text-hmi-primary tabular-nums"
          >
            V{diag.estimatedVersion} ({diag.modulesPerSide}×{diag.modulesPerSide}) •{' '}
            {diag.effectiveEcc}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wide text-hmi-muted">
            Payload
          </div>
          <div
            data-testid="metric-payload-bytes"
            className={`mt-0.5 font-mono text-sm font-bold tabular-nums ${
              diag.isPayloadOversized ? 'text-hmi-error' : 'text-hmi-primary'
            }`}
          >
            {diag.payloadBytes} B ({diag.saturationPercent}%)
          </div>
        </div>
      </div>

      {/* Real-Time Optical Verification Worker (jsQR + Stress Test) */}
      <OpticalVerifierBadge />

      {/* Transparent Alpha Surface Notice */}
      {project.style.transparentBg && (
        <div
          data-testid="transparent-bg-notice"
          className="rounded-hmi border border-hmi-info/40 bg-sky-500/10 p-3 text-left text-xs text-hmi-info"
        >
          <p className="font-bold">Fondo Transparente (Canal Alfa) Activo</p>
          <p className="mt-0.5 leading-relaxed opacity-90">
            El contraste final depende de la superficie destino donde se imprima o proyecte el QR.
            La métrica inferior utiliza blanco (#FFFFFF) como referencia orientativa.
          </p>
        </div>
      )}

      {/* Explicit Inverted Polarity Alert (Bug #4 fix) */}
      {diag.isInvertedPolarity && (
        <div
          data-testid="inverted-polarity-alert"
          role="alert"
          className="flex items-start gap-2.5 rounded-hmi border border-hmi-error/50 bg-red-500/10 p-3 text-left text-xs text-hmi-error"
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-bold">Alerta de Polaridad Invertida (ISO/IEC 18004)</p>
            <p className="mt-0.5 leading-relaxed opacity-90">
              El fondo es más oscuro o igual de luminoso que los módulos. Muchos lectores ópticos
              industriales y cámaras fallan al decodificar códigos claros sobre fondo oscuro.
            </p>
          </div>
        </div>
      )}

      {/* WCAG / ISO 9241-110 Contrast Ratio Monitor */}
      <div
        data-testid="contrast-monitor"
        data-compliant={diag.isContrastCompliant ? 'true' : 'false'}
        className={`rounded-hmi border p-3 text-left text-xs ${
          diag.isContrastCompliant && !diag.isInvertedPolarity
            ? 'border-hmi-success/40 bg-emerald-500/10 text-hmi-success'
            : 'border-hmi-warning/50 bg-amber-500/10 text-hmi-warning'
        }`}
      >
        <div className="flex items-center justify-between gap-2 font-bold">
          <span className="inline-flex items-center gap-1.5">
            {diag.isContrastCompliant && !diag.isInvertedPolarity ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Contraste Conforme WCAG / ISO 9241-110
              </>
            ) : (
              <>
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {diag.isContrastCompliant
                  ? 'Contraste numérico alto, pero polaridad invertida'
                  : 'Contraste Insuficiente (< 4.5 : 1)'}
              </>
            )}
          </span>
          <span
            data-testid="contrast-ratio-badge"
            className="rounded-full bg-black/20 px-2.5 py-0.5 font-mono text-xs font-extrabold tabular-nums"
          >
            {diag.minContrastRatio.toFixed(2)} : 1
          </span>
        </div>
        <p className="mt-1.5 leading-relaxed opacity-90">
          {project.style.transparentBg
            ? 'Fondo transparente activo (evaluado contra referencia blanca #FFFFFF). Verifica contraste contra el soporte final.'
            : diag.isContrastCompliant
              ? 'Supera el umbral mínimo de 4.5:1 para escaneo fiable en condiciones variables.'
              : 'Alto riesgo de fallo de lectura óptica. Aumenta la diferencia de luminancia entre módulos y fondo.'}
        </p>
      </div>

      {/* Optical Scan Distance Calculator (10:1 density-adjusted) */}
      <div className="rounded-hmi border border-hmi-border bg-hmi-elevated p-3">
        <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-hmi-secondary">
          <Ruler className="h-4 w-4 text-hmi-info" aria-hidden="true" />
          Tamaño físico mínimo recomendado (Regla 10:1 por densidad)
        </div>
        <div
          data-testid="scan-distance-table"
          className="grid grid-cols-3 gap-2 text-center font-mono text-xs tabular-nums"
        >
          <div className="rounded-lg border border-hmi-border bg-hmi-surface p-2">
            <div className="text-[11px] text-hmi-muted">A 30 cm</div>
            <div className="mt-0.5 font-bold text-hmi-primary">
              ≥ {diag.scanDistancesCm.d30cm} cm
            </div>
          </div>
          <div className="rounded-lg border border-hmi-border bg-hmi-surface p-2">
            <div className="text-[11px] text-hmi-muted">A 1 m</div>
            <div className="mt-0.5 font-bold text-hmi-primary">
              ≥ {diag.scanDistancesCm.d100cm} cm
            </div>
          </div>
          <div className="rounded-lg border border-hmi-border bg-hmi-surface p-2">
            <div className="text-[11px] text-hmi-muted">A 3 m</div>
            <div className="mt-0.5 font-bold text-hmi-primary">
              ≥ {diag.scanDistancesCm.d300cm} cm
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
