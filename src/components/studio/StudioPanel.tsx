import { useState, type ReactNode } from 'react';
import {
  ChevronDown,
  Frame,
  Image as ImageIcon,
  Layers,
  Lock,
  Palette,
  Shield,
} from 'lucide-react';
import type { ErrorCorrectionLevel } from '../../core/types';
import { useQRStore } from '../../store/useQRStore';
import { CornersBackgroundSection } from './CornersBackgroundSection';
import { CtaFrameEditor } from './CtaFrameEditor';
import { DotsGradientSection } from './DotsGradientSection';
import { LogoEngineSection } from './LogoEngineSection';
import { PresetsBar } from './PresetsBar';

interface AccordionBlockProps {
  id: string;
  title: string;
  icon: ReactNode;
  badge?: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}

function AccordionBlock({
  id,
  title,
  icon,
  badge,
  open,
  onToggle,
  children,
}: AccordionBlockProps) {
  return (
    <div className="hmi-card overflow-hidden">
      <button
        type="button"
        id={id}
        onClick={onToggle}
        aria-expanded={open}
        className="flex min-h-touch w-full cursor-pointer items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold text-hmi-primary hover:bg-hmi-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-hmi-focus"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          {icon}
          <span className="truncate">{title}</span>
          {badge && (
            <span className="rounded-full border border-hmi-border bg-hmi-elevated px-2 py-0.5 font-mono text-[11px] font-semibold text-hmi-secondary">
              {badge}
            </span>
          )}
        </span>
        <ChevronDown
          className={`h-5 w-5 shrink-0 text-hmi-muted transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>
      {open && <div className="border-t border-hmi-border p-4">{children}</div>}
    </div>
  );
}

export function StudioPanel() {
  const style = useQRStore((s) => s.project.style);
  const frame = useQRStore((s) => s.project.frame);
  const logo = useQRStore((s) => s.project.logo);
  const updateStyle = useQRStore((s) => s.updateStyle);

  const [openDots, setOpenDots] = useState(true);
  const [openCorners, setOpenCorners] = useState(false);
  const [openFrame, setOpenFrame] = useState(false);
  const [openLogo, setOpenLogo] = useState(false);
  const [openIso, setOpenIso] = useState(false);

  return (
    <div className="space-y-3">
      <PresetsBar />

      <AccordionBlock
        id="acc-dots-gradients"
        title="Puntos de Matriz y Degradados"
        icon={<Palette className="h-5 w-5 shrink-0 text-hmi-accent" aria-hidden="true" />}
        open={openDots}
        onToggle={() => setOpenDots((o) => !o)}
      >
        <DotsGradientSection />
      </AccordionBlock>

      <AccordionBlock
        id="acc-corners-bg"
        title="Esquinas Independientes y Fondo (Alfa)"
        icon={<Layers className="h-5 w-5 shrink-0 text-hmi-info" aria-hidden="true" />}
        badge={style.transparentBg ? 'Alfa' : undefined}
        open={openCorners}
        onToggle={() => setOpenCorners((o) => !o)}
      >
        <CornersBackgroundSection />
      </AccordionBlock>

      <AccordionBlock
        id="acc-cta-frames"
        title="Marcos Vectoriales con Llamada a la Acción (CTA)"
        icon={<Frame className="h-5 w-5 shrink-0 text-hmi-success" aria-hidden="true" />}
        badge={frame.template !== 'none' ? frame.label || frame.template : undefined}
        open={openFrame}
        onToggle={() => setOpenFrame((o) => !o)}
      >
        <CtaFrameEditor />
      </AccordionBlock>

      <AccordionBlock
        id="acc-logo-engine"
        title="Motor de Logo Pro y Galería SVG Local"
        icon={<ImageIcon className="h-5 w-5 shrink-0 text-hmi-warning" aria-hidden="true" />}
        badge={logo.active ? 'ECC H' : undefined}
        open={openLogo}
        onToggle={() => setOpenLogo((o) => !o)}
      >
        <LogoEngineSection />
      </AccordionBlock>

      <AccordionBlock
        id="acc-iso-standards"
        title="Normativa ISO/IEC 18004 (Quiet Zone & ECC)"
        icon={<Shield className="h-5 w-5 shrink-0 text-hmi-info" aria-hidden="true" />}
        open={openIso}
        onToggle={() => setOpenIso((o) => !o)}
      >
        <div className="space-y-4">
          <label className="flex min-h-touch cursor-pointer items-center gap-3 select-none">
            <input
              id="check-quiet-zone"
              type="checkbox"
              checked={style.quietZone}
              onChange={(e) => updateStyle({ quietZone: e.target.checked })}
              className="h-5 w-5 cursor-pointer accent-indigo-600"
            />
            <span className="text-sm font-semibold text-hmi-primary">
              Quiet Zone dinámica real ≥ 4 módulos [ISO/IEC 18004]
            </span>
          </label>

          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label
                htmlFor="select-error-level"
                className="text-xs font-semibold uppercase tracking-wide text-hmi-muted"
              >
                Nivel de Corrección de Error (ECC)
              </label>
              {logo.active && (
                <span
                  data-testid="ecc-lock-badge"
                  className="inline-flex items-center gap-1 text-xs font-bold text-hmi-warning"
                >
                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                  Forzado Nivel H por Logo
                </span>
              )}
            </div>
            <select
              id="select-error-level"
              value={logo.active ? 'H' : style.errorLevel}
              disabled={logo.active}
              onChange={(e) =>
                updateStyle({ errorLevel: e.target.value as ErrorCorrectionLevel })
              }
              className="hmi-input cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
            >
              <option value="L">Nivel L (7% — Máxima densidad)</option>
              <option value="M">Nivel M (15% — Estándar)</option>
              <option value="Q">Nivel Q (25% — Alta resiliencia)</option>
              <option value="H">Nivel H (30% — Máxima redundancia)</option>
            </select>
          </div>
        </div>
      </AccordionBlock>
    </div>
  );
}
