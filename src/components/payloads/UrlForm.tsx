import { getUtf8ByteLength } from '../../core/standards';
import { useQRStore } from '../../store/useQRStore';

const QUICK_SHORTCUTS = [
  { label: 'GitHub', value: 'https://github.com' },
  { label: 'LinkedIn', value: 'https://linkedin.com/in/' },
  { label: 'Instagram', value: 'https://instagram.com/' },
  { label: 'YouTube', value: 'https://youtube.com/' },
  { label: 'Web Corporativa', value: 'https://ejemplo.com' },
] as const;

export function UrlForm() {
  const text = useQRStore((s) => s.project.tabData.url.text);
  const updateTabData = useQRStore((s) => s.updateTabData);

  const byteCount = getUtf8ByteLength(text);
  const saturationPct = Math.min(100, Math.round((byteCount / 1273) * 100));
  const barColor =
    saturationPct >= 80
      ? 'bg-hmi-error'
      : saturationPct >= 45
        ? 'bg-hmi-warning'
        : 'bg-hmi-success';

  return (
    <div role="tabpanel" id="panel-url" aria-labelledby="tab-url" className="space-y-4">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="input-url-text" className="text-sm font-semibold text-hmi-secondary">
            URL o Texto Libre <span className="text-hmi-error">*</span>
          </label>
          <span className="font-mono text-xs text-hmi-muted tabular-nums">
            {text.length} chars • {byteCount} B ({saturationPct}%)
          </span>
        </div>
        <textarea
          id="input-url-text"
          rows={3}
          value={text}
          onChange={(e) => updateTabData('url', { text: e.target.value }, 'url:text')}
          placeholder="https://ejemplo.com o cualquier texto libre..."
          className="hmi-input resize-y"
        />

        {/* Saturation meter */}
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-hmi-elevated">
          <div
            className={`h-full rounded-full ${barColor}`}
            style={{ width: `${Math.max(2, saturationPct)}%` }}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-hmi-muted">Atajos:</span>
        {QUICK_SHORTCUTS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => updateTabData('url', { text: item.value })}
            className="hmi-interactive min-h-[36px] cursor-pointer rounded-full border border-hmi-border bg-hmi-elevated px-3 text-xs font-semibold text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
          >
            {item.label}
          </button>
        ))}
      </div>
    </div>
  );
}
