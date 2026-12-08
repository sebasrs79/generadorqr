import type {
  ErrorCorrectionLevel,
  QRDiagnosticReport,
  QRProjectState,
  ScanDistancesCm,
} from './types';

/**
 * ISO/IEC 18004 Byte-mode capacity table for QR Versions 1..40 per Error Correction Level.
 */
const BYTE_CAPACITY_TABLE: Record<ErrorCorrectionLevel, readonly number[]> = {
  L: [
    17, 32, 53, 78, 106, 134, 154, 192, 230, 271,
    321, 367, 425, 458, 520, 586, 644, 718, 792, 858,
    929, 1003, 1091, 1171, 1273, 1367, 1465, 1528, 1628, 1732,
    1840, 1952, 2068, 2188, 2303, 2431, 2563, 2699, 2809, 2953,
  ],
  M: [
    14, 26, 42, 62, 84, 106, 122, 152, 180, 213,
    251, 287, 331, 362, 412, 450, 504, 560, 624, 666,
    711, 779, 857, 911, 997, 1059, 1125, 1190, 1264, 1370,
    1452, 1538, 1628, 1722, 1809, 1911, 1989, 2099, 2213, 2331,
  ],
  Q: [
    11, 20, 32, 46, 60, 74, 86, 108, 130, 151,
    177, 203, 241, 258, 292, 322, 364, 394, 442, 482,
    509, 565, 611, 661, 715, 751, 805, 868, 908, 982,
    1030, 1112, 1168, 1228, 1283, 1351, 1423, 1499, 1579, 1663,
  ],
  H: [
    7, 14, 24, 34, 44, 58, 64, 84, 98, 119,
    137, 155, 177, 194, 220, 250, 280, 310, 338, 382,
    403, 439, 461, 511, 535, 593, 625, 658, 698, 742,
    790, 842, 898, 958, 983, 1051, 1093, 1139, 1219, 1273,
  ],
};

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RgbColor | null {
  const clean = hex.replace('#', '').trim();
  const normalized =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (normalized.length !== 6) return null;
  const num = Number.parseInt(normalized, 16);
  if (Number.isNaN(num)) return null;
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

/**
 * WCAG 2.1 / ISO 9241-110 Relative Luminance [0..1]
 */
export function calculateLuminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const linearize = (channel: number): number => {
    const v = channel / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * linearize(rgb.r) + 0.7152 * linearize(rgb.g) + 0.0722 * linearize(rgb.b);
}

/**
 * WCAG 2.1 Contrast Ratio [1..21]
 */
export function calculateContrastRatio(hexFore: string, hexBack: string): number {
  const l1 = calculateLuminance(hexFore);
  const l2 = calculateLuminance(hexBack);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export function getUtf8ByteLength(payload: string): number {
  return new TextEncoder().encode(payload).length;
}

export function estimateQrVersion(
  byteLength: number,
  ecc: ErrorCorrectionLevel,
): { version: number; modulesPerSide: number; maxCapacityBytes: number; isOversized: boolean } {
  const table = BYTE_CAPACITY_TABLE[ecc];
  const maxCapacityBytes = table[table.length - 1] ?? 1273;
  for (let i = 0; i < table.length; i++) {
    const cap = table[i] ?? 0;
    if (byteLength <= cap) {
      const version = i + 1;
      return {
        version,
        modulesPerSide: 17 + 4 * version,
        maxCapacityBytes,
        isOversized: false,
      };
    }
  }
  return {
    version: 40,
    modulesPerSide: 177,
    maxCapacityBytes,
    isOversized: true,
  };
}

/**
 * ISO/IEC 18004 Real Dynamic Quiet Zone (>= 4 real modules around matrix of M modules):
 * marginPx = Math.ceil((size * 4) / (M + 8))
 */
export function calculateQuietZonePx(
  sizePx: number,
  modulesPerSide: number,
  enabled: boolean,
): number {
  if (!enabled) return 0;
  return Math.ceil((sizePx * 4) / (modulesPerSide + 8));
}

/**
 * Optical 10:1 scan distance rule adjusted by QR module density.
 * Returns recommended minimum physical width (in cm) for scanning at 30cm, 1m, and 3m.
 */
export function calculateScanDistancesCm(modulesPerSide: number): ScanDistancesCm {
  const calc = (distanceCm: number): number => {
    const baseTenToOne = distanceCm / 10;
    const densityAdjusted = (modulesPerSide + 8) * 0.04 * (distanceCm / 30);
    return Math.round(Math.max(baseTenToOne, densityAdjusted) * 10) / 10;
  };
  return {
    d30cm: calc(30),
    d100cm: calc(100),
    d300cm: calc(300),
  };
}

export function evaluateQrDiagnostics(state: QRProjectState): QRDiagnosticReport {
  const effectiveEcc: ErrorCorrectionLevel = state.logo.active ? 'H' : state.style.errorLevel;
  const payload = state.compiledPayload || ' ';
  const payloadBytes = getUtf8ByteLength(payload);
  const { version, modulesPerSide, maxCapacityBytes, isOversized } = estimateQrVersion(
    payloadBytes,
    effectiveEcc,
  );
  const saturationPercent = Math.min(100, Math.round((payloadBytes / maxCapacityBytes) * 100));

  const fgColors: string[] =
    state.style.colorMode === 'solid'
      ? [state.style.dotColor]
      : [state.style.gradColor1, state.style.gradColor2];

  // Include independent corner colors in worst-case contrast analysis
  fgColors.push(state.style.cornerSquareColor, state.style.cornerDotColor);

  const referenceBg = state.style.transparentBg ? '#ffffff' : state.style.bgColor;
  const ratios = fgColors.map((fg) => calculateContrastRatio(fg, referenceBg));
  const minContrastRatio = Math.min(...ratios);

  const bgLuminance = calculateLuminance(referenceBg);
  const maxFgLuminance = Math.max(...fgColors.map((fg) => calculateLuminance(fg)));
  const isInvertedPolarity = !state.style.transparentBg && bgLuminance <= maxFgLuminance;

  const quietZonePxAt400 = calculateQuietZonePx(400, modulesPerSide, state.style.quietZone);

  return {
    payloadBytes,
    maxCapacityBytes,
    saturationPercent,
    estimatedVersion: version,
    modulesPerSide,
    quietZoneModules: state.style.quietZone ? 4 : 0,
    quietZonePxAt400,
    effectiveEcc,
    isPayloadOversized: isOversized,
    minContrastRatio,
    isContrastCompliant: minContrastRatio >= 4.5,
    isInvertedPolarity,
    scanDistancesCm: calculateScanDistancesCm(modulesPerSide),
    verification: {
      status: 'idle',
      decodedText: null,
      durationMs: null,
    },
    stressTest: {
      status: 'idle',
      message: null,
    },
  };
}
