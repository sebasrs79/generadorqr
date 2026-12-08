import { useState } from 'react';
import { ChevronDown, Lock, Palette, Shield } from 'lucide-react';
import type {
  ColorMode,
  CornerDotShape,
  CornerSquareShape,
  DotShape,
  ErrorCorrectionLevel,
} from '../../core/types';
import { isSafeHexColor } from '../../services/sanitizer';
import { useQRStore } from '../../store/useQRStore';

const DOT_SWATCHES = ['#0f172a', '#4f46e5', '#0284c7', '#059669', '#dc2626', '#ffffff'] as const;
const BG_SWATCHES = ['#ffffff', '#f8fafc', '#fef3c7', '#e0e7ff', '#090d16'] as const;

export function StudioPanel() {
  const style = useQRStore((s) => s.project.style);
  const logoActive = useQRStore((s) => s.project.logo.active);
  const updateStyle = useQRStore((s) => s.updateStyle);

  const [openDots, setOpenDots] = useState(true);
  const [openIso, setOpenIso] = useState(true);

  const applyDotColor = (hex: string) => {
    updateStyle(
      {
        dotColor: hex,
        cornerSquareColor: hex,
        cornerDotColor: hex,
      },
      'style:dotColor',
    );
  };

  return (
    <div className="space-y-3">
      {/* Accordion 1: Matrix Dots, Colors & Corners */}
      <div className="hmi-card overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenDots((o) => !o)}
          aria-expanded={openDots}
          className="flex min-h-touch w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-bold text-hmi-primary hover:bg-hmi-elevated"
        >
          <span className="flex items-center gap-2.5">
            <Palette className="h-5 w-5 text-hmi-accent" aria-hidden="true" />
            Estética de Matriz, Colores y Esquinas
          </span>
          <ChevronDown
            className={`h-5 w-5 text-hmi-muted transition-transform duration-150 ${
              openDots ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openDots && (
          <div className="space-y-4 border-t border-hmi-border p-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="select-dot-shape"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
                >
                  Forma de Puntos
                </label>
                <select
                  id="select-dot-shape"
                  value={style.dotShape}
                  onChange={(e) => updateStyle({ dotShape: e.target.value as DotShape })}
                  className="hmi-input cursor-pointer"
                >
                  <option value="rounded">Redondeados (Moderno)</option>
                  <option value="dots">Círculos (Dots)</option>
                  <option value="classy">Elegante (Classy)</option>
                  <option value="classy-rounded">Elegante Redondeado</option>
                  <option value="square">Cuadrado Clásico</option>
                  <option value="extra-rounded">Extra Redondeado</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="select-color-mode"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
                >
                  Modo de Color
                </label>
                <select
                  id="select-color-mode"
                  value={style.colorMode}
                  onChange={(e) => updateStyle({ colorMode: e.target.value as ColorMode })}
                  className="hmi-input cursor-pointer"
                >
                  <option value="solid">Color Sólido</option>
                  <option value="linear">Degradado Lineal</option>
                  <option value="radial">Degradado Radial</option>
                </select>
              </div>
            </div>

            {style.colorMode === 'solid' ? (
              <div>
                <label
                  htmlFor="hex-dot-color"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
                >
                  Color de Puntos
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    id="picker-dot-color"
                    type="color"
                    aria-label="Selector visual color de puntos"
                    value={style.dotColor}
                    onChange={(e) => applyDotColor(e.target.value)}
                    className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                  />
                  <input
                    id="hex-dot-color"
                    type="text"
                    maxLength={7}
                    value={style.dotColor.toUpperCase()}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (isSafeHexColor(val)) applyDotColor(val.toLowerCase());
                    }}
                    className="hmi-input w-32 font-mono uppercase tabular-nums"
                  />
                  <div className="flex flex-wrap gap-2">
                    {DOT_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        aria-label={`Aplicar color de puntos ${swatch}`}
                        onClick={() => applyDotColor(swatch)}
                        className="hmi-interactive h-9 w-9 cursor-pointer rounded-full border-2 border-hmi-border hover:border-hmi-focus"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="picker-grad-1"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
                    >
                      Color Inicial
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="picker-grad-1"
                        type="color"
                        value={style.gradColor1}
                        onChange={(e) =>
                          updateStyle(
                            {
                              gradColor1: e.target.value,
                              cornerSquareColor: e.target.value,
                              cornerDotColor: e.target.value,
                            },
                            'style:g1',
                          )
                        }
                        className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                      />
                      <span className="font-mono text-sm uppercase text-hmi-secondary tabular-nums">
                        {style.gradColor1}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="picker-grad-2"
                      className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
                    >
                      Color Final
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="picker-grad-2"
                        type="color"
                        value={style.gradColor2}
                        onChange={(e) => updateStyle({ gradColor2: e.target.value }, 'style:g2')}
                        className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                      />
                      <span className="font-mono text-sm uppercase text-hmi-secondary tabular-nums">
                        {style.gradColor2}
                      </span>
                    </div>
                  </div>
                </div>

                {style.colorMode === 'linear' && (
                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs font-semibold text-hmi-secondary">
                      <label htmlFor="range-grad-angle">Ángulo del Degradado</label>
                      <span className="font-mono text-hmi-accent tabular-nums">
                        {style.gradAngle}°
                      </span>
                    </div>
                    <input
                      id="range-grad-angle"
                      type="range"
                      min={0}
                      max={360}
                      step={5}
                      value={style.gradAngle}
                      onChange={(e) =>
                        updateStyle({ gradAngle: Number(e.target.value) }, 'style:angle')
                      }
                      className="h-8 w-full cursor-pointer accent-indigo-600"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Background & Corner Shapes */}
            <div>
              <label
                htmlFor="hex-bg-color"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
              >
                Color de Fondo
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  id="picker-bg-color"
                  type="color"
                  aria-label="Selector visual color de fondo"
                  value={style.bgColor}
                  onChange={(e) => updateStyle({ bgColor: e.target.value }, 'style:bgColor')}
                  className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                />
                <input
                  id="hex-bg-color"
                  type="text"
                  maxLength={7}
                  value={style.bgColor.toUpperCase()}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (isSafeHexColor(val)) updateStyle({ bgColor: val.toLowerCase() }, 'style:bgColor');
                  }}
                  className="hmi-input w-32 font-mono uppercase tabular-nums"
                />
                <div className="flex flex-wrap gap-2">
                  {BG_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      aria-label={`Aplicar color de fondo ${swatch}`}
                      onClick={() => updateStyle({ bgColor: swatch })}
                      className="hmi-interactive h-9 w-9 cursor-pointer rounded-full border-2 border-hmi-border hover:border-hmi-focus"
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="select-corner-square"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
                >
                  Marco de Esquinas
                </label>
                <select
                  id="select-corner-square"
                  value={style.cornerSquareShape}
                  onChange={(e) =>
                    updateStyle({ cornerSquareShape: e.target.value as CornerSquareShape })
                  }
                  className="hmi-input cursor-pointer"
                >
                  <option value="extra-rounded">Redondeado Suave</option>
                  <option value="dot">Circular (Dot)</option>
                  <option value="square">Cuadrado</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="select-corner-dot"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
                >
                  Punto de Esquinas
                </label>
                <select
                  id="select-corner-dot"
                  value={style.cornerDotShape}
                  onChange={(e) =>
                    updateStyle({ cornerDotShape: e.target.value as CornerDotShape })
                  }
                  className="hmi-input cursor-pointer"
                >
                  <option value="dot">Punto Circular</option>
                  <option value="square">Punto Cuadrado</option>
                </select>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Accordion 2: ISO/IEC 18004 Quiet Zone & ECC */}
      <div className="hmi-card overflow-hidden">
        <button
          type="button"
          onClick={() => setOpenIso((o) => !o)}
          aria-expanded={openIso}
          className="flex min-h-touch w-full cursor-pointer items-center justify-between px-4 py-3 text-left text-sm font-bold text-hmi-primary hover:bg-hmi-elevated"
        >
          <span className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-hmi-info" aria-hidden="true" />
            Normativa ISO/IEC 18004 (Quiet Zone &amp; ECC)
          </span>
          <ChevronDown
            className={`h-5 w-5 text-hmi-muted transition-transform duration-150 ${
              openIso ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {openIso && (
          <div className="space-y-4 border-t border-hmi-border p-4">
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
                {logoActive && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-hmi-warning">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Forzado H por Logo
                  </span>
                )}
              </div>
              <select
                id="select-error-level"
                value={logoActive ? 'H' : style.errorLevel}
                disabled={logoActive}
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
        )}
      </div>
    </div>
  );
}
