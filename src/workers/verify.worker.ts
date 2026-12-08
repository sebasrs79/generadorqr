/// <reference lib="webworker" />
import jsQR from 'jsqr';

export type VerifyWorkerRequest =
  | {
      type: 'VERIFY';
      requestId: number;
      width: number;
      height: number;
      buffer: ArrayBuffer;
      expectedPayload: string;
    }
  | {
      type: 'STRESS_TEST';
      requestId: number;
      width: number;
      height: number;
      buffer: ArrayBuffer;
      expectedPayload: string;
    };

export type VerifyWorkerResponse =
  | {
      type: 'VERIFY_RESULT';
      requestId: number;
      verified: boolean;
      decodedText: string | null;
      exactMatch: boolean;
      durationMs: number;
    }
  | {
      type: 'STRESS_RESULT';
      requestId: number;
      passed: boolean;
      decodedText: string | null;
      exactMatch: boolean;
      durationMs: number;
    }
  | {
      type: 'ERROR';
      requestId: number;
      message: string;
    };

/**
 * Flattens semi-transparent / transparent pixels against white (#FFFFFF)
 * so jsQR can decode transparent-background QR previews accurately
 * without affecting solid low-contrast / white-on-white failure detection.
 */
function flattenAlphaToWhite(src: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(src.length);
  for (let i = 0; i < src.length; i += 4) {
    const a = (src[i + 3] ?? 255) / 255;
    if (a >= 0.999) {
      out[i] = src[i] ?? 255;
      out[i + 1] = src[i + 1] ?? 255;
      out[i + 2] = src[i + 2] ?? 255;
      out[i + 3] = 255;
    } else {
      const inv = 1 - a;
      out[i] = Math.round((src[i] ?? 0) * a + 255 * inv);
      out[i + 1] = Math.round((src[i + 1] ?? 0) * a + 255 * inv);
      out[i + 2] = Math.round((src[i + 2] ?? 0) * a + 255 * inv);
      out[i + 3] = 255;
    }
  }
  return out;
}

/**
 * Applies a 3x3 Gaussian blur kernel + 55% contrast reduction to simulate
 * adverse camera focus and poor ambient lighting conditions.
 */
function applyOpticalStressFilter(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(rgba.length);
  const contrastFactor = 0.55;

  for (let y = 0; y < height; y++) {
    const yPrev = Math.max(0, y - 1);
    const yNext = Math.min(height - 1, y + 1);

    for (let x = 0; x < width; x++) {
      const xPrev = Math.max(0, x - 1);
      const xNext = Math.min(width - 1, x + 1);

      const idx = (y * width + x) * 4;
      const iTL = (yPrev * width + xPrev) * 4;
      const iTC = (yPrev * width + x) * 4;
      const iTR = (yPrev * width + xNext) * 4;
      const iML = (y * width + xPrev) * 4;
      const iMC = idx;
      const iMR = (y * width + xNext) * 4;
      const iBL = (yNext * width + xPrev) * 4;
      const iBC = (yNext * width + x) * 4;
      const iBR = (yNext * width + xNext) * 4;

      for (let c = 0; c < 3; c++) {
        const blurred =
          ((rgba[iTL + c] ?? 255) +
            2 * (rgba[iTC + c] ?? 255) +
            (rgba[iTR + c] ?? 255) +
            2 * (rgba[iML + c] ?? 255) +
            4 * (rgba[iMC + c] ?? 255) +
            2 * (rgba[iMR + c] ?? 255) +
            (rgba[iBL + c] ?? 255) +
            2 * (rgba[iBC + c] ?? 255) +
            (rgba[iBR + c] ?? 255)) /
          16;

        const lowContrast = 128 + (blurred - 128) * contrastFactor;
        out[idx + c] = Math.max(0, Math.min(255, Math.round(lowContrast)));
      }
      out[idx + 3] = 255;
    }
  }

  return out;
}

self.onmessage = (event: MessageEvent<VerifyWorkerRequest>) => {
  const msg = event.data;
  const startedAt = performance.now();

  try {
    const rawPixels = new Uint8ClampedArray(msg.buffer);
    const flattened = flattenAlphaToWhite(rawPixels);

    if (msg.type === 'VERIFY') {
      const decoded = jsQR(flattened, msg.width, msg.height, {
        inversionAttempts: 'attemptBoth',
      });
      const decodedText = decoded?.data ?? null;
      const exactMatch = decodedText !== null && decodedText === msg.expectedPayload;
      const response: VerifyWorkerResponse = {
        type: 'VERIFY_RESULT',
        requestId: msg.requestId,
        verified: exactMatch,
        decodedText,
        exactMatch,
        durationMs: Math.round(performance.now() - startedAt),
      };
      self.postMessage(response);
      return;
    }

    if (msg.type === 'STRESS_TEST') {
      const stressed = applyOpticalStressFilter(flattened, msg.width, msg.height);
      const decoded = jsQR(stressed, msg.width, msg.height, {
        inversionAttempts: 'attemptBoth',
      });
      const decodedText = decoded?.data ?? null;
      const exactMatch = decodedText !== null && decodedText === msg.expectedPayload;
      const response: VerifyWorkerResponse = {
        type: 'STRESS_RESULT',
        requestId: msg.requestId,
        passed: exactMatch,
        decodedText,
        exactMatch,
        durationMs: Math.round(performance.now() - startedAt),
      };
      self.postMessage(response);
    }
  } catch (err) {
    const response: VerifyWorkerResponse = {
      type: 'ERROR',
      requestId: msg.requestId,
      message: err instanceof Error ? err.message : 'Error interno en worker óptico.',
    };
    self.postMessage(response);
  }
};
