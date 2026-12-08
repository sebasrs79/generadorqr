import QRCodeStyling, { type Options } from 'qr-code-styling';
import {
  calculateQuietZonePx,
  estimateQrVersion,
  getUtf8ByteLength,
} from './standards';
import type { ExportRasterFormat, QRProjectState } from './types';

export const PREVIEW_SIZE_PX = 400;
export const PREVIEW_DEBOUNCE_MS = 120;
export const THUMBNAIL_SIZE_PX = 128;

export interface BuildQrOptionsOverride {
  size?: number;
  type?: 'canvas' | 'svg';
  forceOpaqueBg?: boolean;
}

export function buildQRCodeStylingOptions(
  state: QRProjectState,
  override: BuildQrOptionsOverride = {},
): Options {
  const size = override.size ?? PREVIEW_SIZE_PX;
  const effectiveEcc = state.logo.active ? 'H' : state.style.errorLevel;
  const payload = state.compiledPayload || ' ';
  const bytes = getUtf8ByteLength(payload);
  const { modulesPerSide } = estimateQrVersion(bytes, effectiveEcc);
  const marginPx = calculateQuietZonePx(size, modulesPerSide, state.style.quietZone);

  const dotsOptions: NonNullable<Options['dotsOptions']> = {
    type: state.style.dotShape,
  };

  if (state.style.colorMode === 'solid') {
    dotsOptions.color = state.style.dotColor;
  } else if (state.style.colorMode === 'linear') {
    dotsOptions.gradient = {
      type: 'linear',
      rotation: (state.style.gradAngle * Math.PI) / 180,
      colorStops: [
        { offset: 0, color: state.style.gradColor1 },
        { offset: 1, color: state.style.gradColor2 },
      ],
    };
  } else {
    dotsOptions.gradient = {
      type: 'radial',
      colorStops: [
        { offset: 0, color: state.style.gradColor1 },
        { offset: 1, color: state.style.gradColor2 },
      ],
    };
  }

  const bgColor =
    state.style.transparentBg && !override.forceOpaqueBg
      ? 'transparent'
      : state.style.transparentBg && override.forceOpaqueBg
        ? '#ffffff'
        : state.style.bgColor;

  const options: Options = {
    width: size,
    height: size,
    type: override.type ?? 'canvas',
    data: payload,
    margin: marginPx,
    image: state.logo.active && state.logo.dataUrl ? state.logo.dataUrl : undefined,
    dotsOptions,
    backgroundOptions: {
      color: bgColor,
    },
    imageOptions: {
      crossOrigin: 'anonymous',
      margin: state.logo.haloMargin,
      imageSize: state.logo.size,
      hideBackgroundDots: true,
    },
    cornersSquareOptions: {
      type: state.style.cornerSquareShape,
      color: state.style.cornerSquareColor,
    },
    cornersDotOptions: {
      type: state.style.cornerDotShape,
      color: state.style.cornerDotColor,
    },
    qrOptions: {
      errorCorrectionLevel: effectiveEcc,
    },
  };

  return options;
}

export class QRPreviewRenderer {
  private instance: QRCodeStyling | null = null;
  private mountedContainer: HTMLElement | null = null;

  public render(container: HTMLElement, state: QRProjectState): void {
    const options = buildQRCodeStylingOptions(state, {
      size: PREVIEW_SIZE_PX,
      type: 'canvas',
    });

    if (!this.instance || this.mountedContainer !== container) {
      this.instance = new QRCodeStyling(options);
      this.mountedContainer = container;
      container.replaceChildren();
      this.instance.append(container);
    } else {
      this.instance.update(options);
    }
  }

  public dispose(): void {
    this.instance = null;
    this.mountedContainer = null;
  }
}

async function rawDataToBlob(raw: unknown, mimeType: string): Promise<Blob> {
  if (!raw) {
    throw new Error('No se pudo generar el binario del código QR.');
  }
  if (raw instanceof Blob) {
    return raw;
  }
  if (raw instanceof Uint8Array) {
    const copy = new Uint8Array(raw.byteLength);
    copy.set(raw);
    return new Blob([copy.buffer], { type: mimeType });
  }
  if (ArrayBuffer.isView(raw)) {
    const view = new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength);
    const copy = new Uint8Array(view.byteLength);
    copy.set(view);
    return new Blob([copy.buffer], { type: mimeType });
  }
  throw new Error('Formato binario devuelto por QRCodeStyling no soportado.');
}

export async function generatePureSvgString(state: QRProjectState, size = 1024): Promise<string> {
  const options = buildQRCodeStylingOptions(state, { size, type: 'svg' });
  const exporter = new QRCodeStyling(options);
  const raw = await exporter.getRawData('svg');
  const blob = await rawDataToBlob(raw, 'image/svg+xml;charset=utf-8');
  return blob.text();
}

export async function generateRasterQrBlob(
  state: QRProjectState,
  format: ExportRasterFormat,
  resolution: number,
): Promise<{ blob: Blob; fallbackBgApplied: boolean }> {
  const fallbackBgApplied = format === 'jpeg' && state.style.transparentBg;
  const options = buildQRCodeStylingOptions(state, {
    size: resolution,
    type: 'canvas',
    forceOpaqueBg: fallbackBgApplied,
  });
  const exporter = new QRCodeStyling(options);
  const raw = await exporter.getRawData(format);
  const mimeMap: Record<ExportRasterFormat, string> = {
    png: 'image/png',
    webp: 'image/webp',
    jpeg: 'image/jpeg',
  };
  const blob = await rawDataToBlob(raw, mimeMap[format]);
  return { blob, fallbackBgApplied };
}

export async function generateThumbnailQrBlob(state: QRProjectState): Promise<Blob | null> {
  try {
    const { blob } = await generateRasterQrBlob(state, 'png', THUMBNAIL_SIZE_PX);
    return blob;
  } catch {
    return null;
  }
}
