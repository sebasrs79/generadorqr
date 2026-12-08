import { CTA_FRAME_CATALOG } from '../../core/presets';
import type { CtaFrameTemplate } from '../../core/types';
import { isSafeHexColor } from '../../services/sanitizer';
import { useQRStore } from '../../store/useQRStore';

export function CtaFrameEditor() {
  const frame = useQRStore((s) => s.project.frame);
  const updateFrame = useQRStore((s) => s.updateFrame);

  const handleSelectTemplate = (template: CtaFrameTemplate, defaultLabel: string) => {
    updateFrame({
      template,
      label: template === 'none' ? '' : defaultLabel,
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {CTA_FRAME_CATALOG.map((item) => {
          const active = frame.template === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`frame-btn-${item.id}`}
              onClick={() => handleSelectTemplate(item.id, item.defaultLabel)}
              className={`hmi-interactive min-h-touch cursor-pointer rounded-hmi border px-3 text-xs font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus ${
                active
                  ? 'border-hmi-accent bg-hmi-accent text-white'
                  : 'border-hmi-border bg-hmi-elevated text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary'
              }`}
            >
              {item.name}
            </button>
          );
        })}
      </div>

      {frame.template !== 'none' && (
        <div className="space-y-4 rounded-hmi border border-hmi-border bg-hmi-elevated p-3.5">
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs font-semibold text-hmi-secondary">
              <label htmlFor="input-frame-label">Texto del Marco CTA (Embebido Vectorial)</label>
              <span className="font-mono text-hmi-muted tabular-nums">
                {frame.label.length} / 32
              </span>
            </div>
            <input
              id="input-frame-label"
              type="text"
              maxLength={32}
              value={frame.label}
              onChange={(e) => updateFrame({ label: e.target.value }, 'frame:label')}
              placeholder="ESCANÉAME"
              className="hmi-input font-bold uppercase tracking-wide"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hex-frame-color"
                className="mb-1.5 block text-xs font-semibold text-hmi-muted"
              >
                Color del Marco
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="picker-frame-color"
                  type="color"
                  aria-label="Color del marco CTA"
                  value={frame.frameColor}
                  onChange={(e) => updateFrame({ frameColor: e.target.value }, 'frame:color')}
                  className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                />
                <input
                  id="hex-frame-color"
                  type="text"
                  maxLength={7}
                  value={frame.frameColor.toUpperCase()}
                  onChange={(e) => {
                    if (isSafeHexColor(e.target.value)) {
                      updateFrame({ frameColor: e.target.value.toLowerCase() }, 'frame:color');
                    }
                  }}
                  className="hmi-input font-mono uppercase tabular-nums"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="hex-frame-text-color"
                className="mb-1.5 block text-xs font-semibold text-hmi-muted"
              >
                Color del Texto CTA
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="picker-frame-text-color"
                  type="color"
                  aria-label="Color del texto del marco CTA"
                  value={frame.textColor}
                  onChange={(e) => updateFrame({ textColor: e.target.value }, 'frame:textColor')}
                  className="h-12 w-12 shrink-0 cursor-pointer rounded-lg border border-hmi-border bg-transparent p-0.5"
                />
                <input
                  id="hex-frame-text-color"
                  type="text"
                  maxLength={7}
                  value={frame.textColor.toUpperCase()}
                  onChange={(e) => {
                    if (isSafeHexColor(e.target.value)) {
                      updateFrame({ textColor: e.target.value.toLowerCase() }, 'frame:textColor');
                    }
                  }}
                  className="hmi-input font-mono uppercase tabular-nums"
                />
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-hmi-secondary">
              <label htmlFor="range-frame-radius">Radio de Borde del Marco</label>
              <span className="font-mono text-hmi-accent tabular-nums">{frame.borderRadius} px</span>
            </div>
            <input
              id="range-frame-radius"
              type="range"
              min={0}
              max={32}
              step={2}
              value={frame.borderRadius}
              onChange={(e) =>
                updateFrame({ borderRadius: Number(e.target.value) }, 'frame:radius')
              }
              className="h-8 w-full cursor-pointer accent-indigo-600"
            />
          </div>
        </div>
      )}
    </div>
  );
}
