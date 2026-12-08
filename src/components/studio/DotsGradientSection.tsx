import type { ColorMode, DotShape } from '../../core/types';
import { isSafeHexColor } from '../../services/sanitizer';
import { useQRStore } from '../../store/useQRStore';

const DOT_SWATCHES = ['#0f172a', '#4f46e5', '#0284c7', '#059669', '#dc2626', '#ffffff'] as const;

export function DotsGradientSection() {
  const style = useQRStore((s) => s.project.style);
  const updateStyle = useQRStore((s) => s.updateStyle);

  return (
    <div className="space-y-4">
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
            Color de Puntos de Matriz (Independiente)
          </label>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <input
                id="picker-dot-color"
                type="color"
                aria-label="Selector visual color de puntos"
                value={style.dotColor}
                onChange={(e) => updateStyle({ dotColor: e.target.value }, 'style:dotColor')}
                className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
              />
              <input
                id="hex-dot-color"
                type="text"
                maxLength={7}
                value={style.dotColor.toUpperCase()}
                onChange={(e) => {
                  if (isSafeHexColor(e.target.value)) {
                    updateStyle({ dotColor: e.target.value.toLowerCase() }, 'style:dotColor');
                  }
                }}
                className="hmi-input w-36 font-mono uppercase tabular-nums"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {DOT_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Aplicar color de puntos ${swatch}`}
                  onClick={() => updateStyle({ dotColor: swatch })}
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
                htmlFor="hex-grad-1"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
              >
                Color Inicial
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="picker-grad-1"
                  type="color"
                  aria-label="Color inicial degradado"
                  value={style.gradColor1}
                  onChange={(e) => updateStyle({ gradColor1: e.target.value }, 'style:g1')}
                  className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                />
                <input
                  id="hex-grad-1"
                  type="text"
                  maxLength={7}
                  value={style.gradColor1.toUpperCase()}
                  onChange={(e) => {
                    if (isSafeHexColor(e.target.value)) {
                      updateStyle({ gradColor1: e.target.value.toLowerCase() }, 'style:g1');
                    }
                  }}
                  className="hmi-input w-28 font-mono uppercase tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="hex-grad-2"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted"
              >
                Color Final
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  id="picker-grad-2"
                  type="color"
                  aria-label="Color final degradado"
                  value={style.gradColor2}
                  onChange={(e) => updateStyle({ gradColor2: e.target.value }, 'style:g2')}
                  className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                />
                <input
                  id="hex-grad-2"
                  type="text"
                  maxLength={7}
                  value={style.gradColor2.toUpperCase()}
                  onChange={(e) => {
                    if (isSafeHexColor(e.target.value)) {
                      updateStyle({ gradColor2: e.target.value.toLowerCase() }, 'style:g2');
                    }
                  }}
                  className="hmi-input w-28 font-mono uppercase tabular-nums"
                />
              </div>
            </div>
          </div>

          {style.colorMode === 'linear' && (
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-semibold text-hmi-secondary">
                <label htmlFor="range-grad-angle">Ángulo del Degradado</label>
                <span className="font-mono text-hmi-accent tabular-nums">{style.gradAngle}°</span>
              </div>
              <input
                id="range-grad-angle"
                type="range"
                min={0}
                max={360}
                step={5}
                value={style.gradAngle}
                onChange={(e) => updateStyle({ gradAngle: Number(e.target.value) }, 'style:angle')}
                className="h-8 w-full cursor-pointer accent-indigo-600"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
