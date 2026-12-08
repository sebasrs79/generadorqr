import jsQR from 'jsqr';
import type { ScanInspectionResult } from '../core/types';
import { classifyScannedPayload } from './sanitizer';

const MAX_SCAN_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_DECODE_DIMENSION = 1400;

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('No se pudo cargar la imagen para decodificar.'));
    };
    img.src = url;
  });
}

export function decodeCanvasWithJsQr(canvas: HTMLCanvasElement): string | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const decoded = jsQR(imgData.data, imgData.width, imgData.height, {
    inversionAttempts: 'attemptBoth',
  });
  return decoded?.data ?? null;
}

export async function decodeQrFromImageBlob(
  blob: Blob,
  source: 'file' | 'clipboard',
): Promise<{ ok: true; result: ScanInspectionResult } | { ok: false; error: string }> {
  if (blob.size > MAX_SCAN_IMAGE_BYTES) {
    return { ok: false, error: 'La imagen supera el tamaño máximo permitido (10 MB).' };
  }
  if (!blob.type.startsWith('image/')) {
    return {
      ok: false,
      error: 'El archivo seleccionado no es una imagen válida (PNG, JPG, WebP, SVG).',
    };
  }

  try {
    const img = await loadImageFromBlob(blob);
    const naturalW = img.naturalWidth || 512;
    const naturalH = img.naturalHeight || 512;
    const scale = Math.min(1, MAX_DECODE_DIMENSION / Math.max(naturalW, naturalH));
    const width = Math.max(1, Math.round(naturalW * scale));
    const height = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) {
      return { ok: false, error: 'Contexto gráfico 2D no disponible en este navegador.' };
    }

    // Paint white surface underneath so transparent-background QR PNGs decode reliably
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const decodedText = decodeCanvasWithJsQr(canvas);
    if (decodedText === null) {
      return {
        ok: false,
        error:
          'No se detectó ningún código QR legible en la imagen. Prueba con mayor nitidez o mejor iluminación.',
      };
    }

    return {
      ok: true,
      result: classifyScannedPayload(decodedText, source),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Error al procesar la imagen del código QR.',
    };
  }
}

export function extractImageFileFromClipboard(event: ClipboardEvent): File | null {
  const items = event.clipboardData?.items;
  if (!items) return null;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item && item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) return file;
    }
  }
  return null;
}

export interface CameraScannerHandle {
  stop: () => void;
}

export async function startCameraQrScanner(
  videoEl: HTMLVideoElement,
  onDecoded: (result: ScanInspectionResult) => void,
  onError: (message: string) => void,
): Promise<CameraScannerHandle | null> {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    onError(
      'Tu navegador o contexto actual no soporta acceso a cámara web. Usa carga de archivo o Ctrl+V.',
    );
    return null;
  }

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' } },
      audio: false,
    });
  } catch {
    onError(
      'No se pudo acceder a la cámara (permiso denegado o dispositivo inexistente). Puedes subir una imagen o pegar con Ctrl+V.',
    );
    return null;
  }

  videoEl.srcObject = stream;
  videoEl.setAttribute('playsinline', 'true');
  await videoEl.play();

  const offscreen = document.createElement('canvas');
  let rafId = 0;
  let stopped = false;
  let lastScanTs = 0;

  const stop = () => {
    if (stopped) return;
    stopped = true;
    window.cancelAnimationFrame(rafId);
    stream.getTracks().forEach((track) => track.stop());
    videoEl.srcObject = null;
  };

  const scanFrame = (ts: number) => {
    if (stopped) return;
    if (ts - lastScanTs >= 160 && videoEl.readyState >= videoEl.HAVE_ENOUGH_DATA) {
      lastScanTs = ts;
      const vw = videoEl.videoWidth;
      const vh = videoEl.videoHeight;
      if (vw > 0 && vh > 0) {
        const scale = Math.min(1, 800 / Math.max(vw, vh));
        offscreen.width = Math.round(vw * scale);
        offscreen.height = Math.round(vh * scale);
        const ctx = offscreen.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(videoEl, 0, 0, offscreen.width, offscreen.height);
          const decoded = decodeCanvasWithJsQr(offscreen);
          if (decoded !== null) {
            stop();
            onDecoded(classifyScannedPayload(decoded, 'camera'));
            return;
          }
        }
      }
    }
    rafId = window.requestAnimationFrame(scanFrame);
  };

  rafId = window.requestAnimationFrame(scanFrame);
  return { stop };
}
