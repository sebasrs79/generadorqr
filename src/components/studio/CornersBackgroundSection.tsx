import { Link2 } from 'lucide-react';
import type { CornerDotShape, CornerSquareShape } from '../../core/types';
import { isSafeHexColor } from '../../services/sanitizer';
import { useQRStore } from '../../store/useQRStore';

const BG_SWATCHES = ['#ffffff', '#f8fafc', '#fef3c7', '#e0e7ff', '#090d16'] as const;

export function CornersBackgroundSection() {
  const style = useQRStore((s) => s.project.style);
  const updateStyle = useQRStore((s) => s.updateStyle);

  const syncCornersWithDots = () => {
    const baseColor = style.colorMode === 'solid' ? style.dotColor : style.gradColor1;
    updateStyle({
      cornerSquareColor: baseColor,
      cornerDotColor: baseColor,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-wide text-hmi-muted">
          Esquinas con Color Independiente
        </span>
        <button
          type="button"
          onClick={syncCornersWithDots}
          className="hmi-interactive inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg border border-hmi-border bg-hmi-elevated px-2.5 text-xs font-semibold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary"
        >
          <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
          Igualar a puntos
        </button>
      </div>

      {/* Outer Corner Square + Independent Color */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-hmi border border-hmi-border bg-hmi-elevated p-3">
          <label
            htmlFor="select-corner-square"
            className="block text-xs font-bold text-hmi-secondary"
          >
            Marco Exterior de Esquinas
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
          <div className="flex items-center gap-2 pt-1">
            <input
              id="picker-corner-square-color"
              type="color"
              aria-label="Color marco exterior de esquinas"
              value={style.cornerSquareColor}
              onChange={(e) =>
                updateStyle({ cornerSquareColor: e.target.value }, 'style:cornerSqColor')
              }
              className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
            />
            <input
              id="hex-corner-square-color"
              type="text"
              maxLength={7}
              aria-label="HEX marco exterior de esquinas"
              value={style.cornerSquareColor.toUpperCase()}
              onChange={(e) => {
                if (isSafeHexColor(e.target.value)) {
                  updateStyle(
                    { cornerSquareColor: e.target.value.toLowerCase() },
                    'style:cornerSqColor',
                  );
                }
              }}
              className="hmi-input font-mono uppercase tabular-nums"
            />
          </div>
        </div>

        {/* Inner Corner Dot + Independent Color */}
        <div className="space-y-2 rounded-hmi border border-hmi-border bg-hmi-elevated p-3">
          <label htmlFor="select-corner-dot" className="block text-xs font-bold text-hmi-secondary">
            Punto Interior de Esquinas
          </label>
          <select
            id="select-corner-dot"
            value={style.cornerDotShape}
            onChange={(e) => updateStyle({ cornerDotShape: e.target.value as CornerDotShape })}
            className="hmi-input cursor-pointer"
          >
            <option value="dot">Punto Circular</option>
            <option value="square">Punto Cuadrado</option>
          </select>
          <div className="flex items-center gap-2 pt-1">
            <input
              id="picker-corner-dot-color"
              type="color"
              aria-label="Color punto interior de esquinas"
              value={style.cornerDotColor}
              onChange={(e) =>
                updateStyle({ cornerDotColor: e.target.value }, 'style:cornerDotColor')
              }
              className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
            />
            <input
              id="hex-corner-dot-color"
              type="text"
              maxLength={7}
              aria-label="HEX punto interior de esquinas"
              value={style.cornerDotColor.toUpperCase()}
              onChange={(e) => {
                if (isSafeHexColor(e.target.value)) {
                  updateStyle(
                    { cornerDotColor: e.target.value.toLowerCase() },
                    'style:cornerDotColor',
                  );
                }
              }}
              className="hmi-input font-mono uppercase tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* Background Color & Real Alpha Transparency Toggle */}
      <div className="space-y-3 border-t border-hmi-border pt-3">
        <label className="flex min-h-touch cursor-pointer items-center gap-3 select-none">
          <input
            id="check-transparent-bg"
            type="checkbox"
            checked={style.transparentBg}
            onChange={(e) => updateStyle({ transparentBg: e.target.checked })}
            className="h-5 w-5 cursor-pointer accent-indigo-600"
          />
          <div>
            <span className="block text-sm font-bold text-hmi-primary">
              Fondo Transparente Real (Canal Alfa)
            </span>
            <span className="block text-xs text-hmi-muted">
              Preservado en PNG, WebP y SVG. En JPEG se aplica fondo blanco automáticamente.
            </span>
          </div>
        </label>

        {!style.transparentBg && (
          <div>
            <label
              htmlFor="hex-bg-color"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
            >
              Color de Fondo Sólido
            </label>
            <div className="space-y-2.5">
              <div className="flex items-center gap-2">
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
                    if (isSafeHexColor(e.target.value)) {
                      updateStyle({ bgColor: e.target.value.toLowerCase() }, 'style:bgColor');
                    }
                  }}
                  className="hmi-input w-36 font-mono uppercase tabular-nums"
                />
              </div>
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
        )}
      </div>
    </div>
  );
}
