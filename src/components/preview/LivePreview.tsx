import { useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';
import { PREVIEW_DEBOUNCE_MS, QRPreviewRenderer } from '../../core/qrEngine';
import { useQRStore } from '../../store/useQRStore';
import type {
  VerifyWorkerRequest,
  VerifyWorkerResponse,
} from '../../workers/verify.worker';

export function LivePreview() {
  const project = useQRStore((s) => s.project);
  const stressTestTriggerCount = useQRStore((s) => s.stressTestTriggerCount);
  const setOpticalVerification = useQRStore((s) => s.setOpticalVerification);
  const setStressTest = useQRStore((s) => s.setStressTest);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<QRPreviewRenderer | null>(null);
  const readbackCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const workerRef = useRef<Worker | null>(null);
  const latestVerifyIdRef = useRef(0);
  const latestStressIdRef = useRef(0);

  // Initialize renderer and dedicated jsQR optical verification Web Worker
  useEffect(() => {
    const renderer = new QRPreviewRenderer();
    rendererRef.current = renderer;

    const worker = new Worker(
      new URL('../../workers/verify.worker.ts', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<VerifyWorkerResponse>) => {
      const msg = event.data;
      if (msg.type === 'VERIFY_RESULT') {
        if (msg.requestId !== latestVerifyIdRef.current) return;
        setOpticalVerification({
          status: msg.verified ? 'verified' : 'failed',
          decodedText: msg.decodedText,
          durationMs: msg.durationMs,
          errorMessage: msg.verified
            ? null
            : msg.decodedText === null
              ? 'jsQR no pudo localizar ni decodificar el patrón óptico.'
              : 'El texto decodificado no coincide exactamente con el payload esperado.',
        });
      } else if (msg.type === 'STRESS_RESULT') {
        if (msg.requestId !== latestStressIdRef.current) return;
        setStressTest({
          status: msg.passed ? 'passed' : 'failed',
          durationMs: msg.durationMs,
          message: msg.passed
            ? `Superó desenfoque 3×3 y contraste reducido (55%) en ${msg.durationMs} ms.`
            : 'Falló lectura bajo desenfoque + bajo contraste. Aumenta contraste o reduce densidad/tamaño de logo.',
        });
      } else if (msg.type === 'ERROR') {
        if (msg.requestId === latestVerifyIdRef.current) {
          setOpticalVerification({
            status: 'failed',
            decodedText: null,
            durationMs: null,
            errorMessage: msg.message,
          });
        } else if (msg.requestId === latestStressIdRef.current) {
          setStressTest({
            status: 'failed',
            durationMs: null,
            message: msg.message,
          });
        }
      }
    };

    return () => {
      renderer.dispose();
      rendererRef.current = null;
      worker.terminate();
      workerRef.current = null;
    };
  }, [setOpticalVerification, setStressTest]);

  const dispatchCanvasToWorker = (mode: 'VERIFY' | 'STRESS_TEST', expectedPayload: string) => {
    const container = containerRef.current;
    const worker = workerRef.current;
    if (!container || !worker) return;

    const canvas = container.querySelector('canvas');
    if (!canvas || canvas.width === 0 || canvas.height === 0) return;

    if (!readbackCanvasRef.current) {
      readbackCanvasRef.current = document.createElement('canvas');
    }
    const scratch = readbackCanvasRef.current;
    scratch.width = canvas.width;
    scratch.height = canvas.height;
    const ctx = scratch.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.clearRect(0, 0, scratch.width, scratch.height);
    ctx.drawImage(canvas, 0, 0);
    const imageData = ctx.getImageData(0, 0, scratch.width, scratch.height);
    const bufferCopy = imageData.data.buffer.slice(0);
    const requestId =
      mode === 'VERIFY'
        ? ++latestVerifyIdRef.current
        : ++latestStressIdRef.current;

    const request: VerifyWorkerRequest = {
      type: mode,
      requestId,
      width: imageData.width,
      height: imageData.height,
      buffer: bufferCopy,
      expectedPayload,
    };

    worker.postMessage(request, [bufferCopy]);
  };

  // Render preview (400px, 120ms debounce) then run real jsQR optical verification in worker
  useEffect(() => {
    const el = containerRef.current;
    const renderer = rendererRef.current;
    if (!el || !renderer) return;

    let cancelled = false;
    setOpticalVerification({
      status: 'verifying',
      decodedText: null,
      durationMs: null,
      errorMessage: null,
    });
    setStressTest({ status: 'idle', durationMs: null, message: null });

    const timer = window.setTimeout(() => {
      void (async () => {
        await renderer.render(el, project);
        if (cancelled) return;
        // Allow QRCodeStyling async canvas image paint (e.g. logo draw) to settle cleanly
        window.requestAnimationFrame(() => {
          window.setTimeout(() => {
            if (cancelled) return;
            dispatchCanvasToWorker('VERIFY', project.compiledPayload || ' ');
          }, 80);
        });
      })();
    }, PREVIEW_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [project, setOpticalVerification, setStressTest]);

  // Execute Stress Test on demand
  useEffect(() => {
    if (stressTestTriggerCount === 0) return;
    dispatchCanvasToWorker('STRESS_TEST', project.compiledPayload || ' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stressTestTriggerCount]);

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
