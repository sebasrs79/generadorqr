import { useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';
import { PREVIEW_DEBOUNCE_MS, QRPreviewRenderer } from '../../core/qrEngine';
import { useQRStore } from '../../store/useQRStore';

export function LivePreview() {
  const project = useQRStore((s) => s.project);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<QRPreviewRenderer | null>(null);

  useEffect(() => {
    const renderer = new QRPreviewRenderer();
    rendererRef.current = renderer;
    return () => {
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    const renderer = rendererRef.current;
    if (!el || !renderer) return;

    const timer = window.setTimeout(() => {
      renderer.render(el, project);
    }, PREVIEW_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [project]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-hmi-border pb-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-hmi-primary">
          <Eye className="h-5 w-5 text-hmi-accent" aria-hidden="true" />
          Visor Óptico en Tiempo Real
        </h2>
        <span className="rounded-full border border-hmi-border bg-hmi-elevated px-2.5 py-0.5 font-mono text-[11px] font-semibold text-hmi-muted tabular-nums">
          400 px • 120 ms
        </span>
      </div>

      <div
        className={`mx-auto flex aspect-square w-full max-w-[340px] items-center justify-center overflow-hidden rounded-hmi border-2 border-hmi-border p-3 ${
          project.style.transparentBg ? 'bg-checkerboard' : 'bg-white'
        }`}
      >
        <div
          ref={containerRef}
          id="qr-canvas-container"
          aria-label="Vista previa del código QR generado"
          className="flex h-full w-full items-center justify-center [&>canvas]:h-auto [&>canvas]:max-h-full [&>canvas]:max-w-full [&>svg]:h-auto [&>svg]:max-h-full [&>svg]:max-w-full"
        />
      </div>
    </div>
  );
}
