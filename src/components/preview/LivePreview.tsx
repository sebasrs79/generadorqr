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
      void renderer.render(el, project);
    }, PREVIEW_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [project]);

  const hasFrame = project.frame.template !== 'none';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between border-b border-hmi-border pb-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-hmi-primary">
          <Eye className="h-5 w-5 text-hmi-accent" aria-hidden="true" />
          Visor Óptico en Tiempo Real
        </h2>
        <div className="flex items-center gap-1.5">
          {project.style.transparentBg && (
            <span
              data-testid="alpha-preview-badge"
              className="rounded-full border border-hmi-info/40 bg-sky-500/10 px-2 py-0.5 font-mono text-[11px] font-bold text-hmi-info"
            >
              Canal Alfa
            </span>
          )}
          <span className="rounded-full border border-hmi-border bg-hmi-elevated px-2.5 py-0.5 font-mono text-[11px] font-semibold text-hmi-muted tabular-nums">
            400 px • 120 ms
          </span>
        </div>
      </div>

      <div
        data-testid="qr-preview-stage"
        data-alpha={project.style.transparentBg ? 'true' : 'false'}
        className={`mx-auto flex w-full max-w-[340px] items-center justify-center overflow-hidden rounded-hmi border-2 border-hmi-border p-3 ${
          hasFrame ? 'min-h-[320px]' : 'aspect-square'
        } ${project.style.transparentBg ? 'bg-checkerboard' : 'bg-white'}`}
      >
        <div
          ref={containerRef}
          id="qr-canvas-container"
          aria-label="Vista previa del código QR generado"
          className="flex h-full w-full items-center justify-center [&>canvas]:h-auto [&>canvas]:max-w-full [&>svg]:h-auto [&>svg]:max-w-full"
        />
      </div>
    </div>
  );
}
