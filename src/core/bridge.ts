import { BUILT_IN_PRESETS } from './presets';
import { generatePureSvgString, generateRasterQrBlob } from './qrEngine';
import { evaluateQrDiagnostics } from './standards';
import type {
  AppTheme,
  CtaFrameTemplate,
  ExportRasterFormat,
  ExportResolution,
  PayloadTabId,
  QRDiagnosticReport,
  QRProjectState,
  WifiEncryption,
} from './types';
import {
  isRecord,
  normalizeLegacyOrV3State,
  sanitizeSvgMarkup,
} from '../services/sanitizer';
import { blobToDataUrl, saveLogoBlob } from '../services/storage';
import { useQRStore } from '../store/useQRStore';

const MAX_LOGO_BYTES = 5 * 1024 * 1024;
const ALLOWED_LOGO_MIME = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
]);

export interface QRImportEventDetail {
  logo?: Blob | File | string;
  fileName?: string;
  state?: unknown;
  data?: string;
  tab?: PayloadTabId;
  preset?: string;
}

export interface QRUpdatedEventDetail {
  version: '3.0.0';
  state: QRProjectState;
  diagnostic: Pick<
    QRDiagnosticReport,
    | 'minContrastRatio'
    | 'isContrastCompliant'
    | 'isInvertedPolarity'
    | 'quietZoneModules'
    | 'effectiveEcc'
  >;
  timestamp: number;
}

export interface QRToolEngineV3 {
  readonly version: '3.0.0';
  readonly standards: readonly ['ISO/IEC 18004', 'ISO 9241-110', 'ISA-101', 'ISO/IEC 27001'];
  getState: () => QRProjectState;
  loadState: (stateObj: unknown) => boolean;
  importLogo: (blobOrDataUrl: Blob | File | string, fileName?: string) => Promise<boolean>;
  removeLogo: () => void;
  exportVectorSVG: () => Promise<string>;
  exportRasterBlob: (
    resolution?: ExportResolution,
    format?: ExportRasterFormat,
  ) => Promise<Blob>;
  applyPreset: (presetId: string) => boolean;
}

declare global {
  interface Window {
    QRToolEngine?: QRToolEngineV3;
  }
}

export async function processLogoInput(
  blobOrDataUrl: Blob | File | string,
  fileName = 'logo-importado.png',
): Promise<{ ok: true; dataUrl: string; blobId: string | null; fileName: string } | { ok: false; error: string }> {
  if (typeof blobOrDataUrl === 'string') {
    const trimmed = blobOrDataUrl.trim();
    if (trimmed.startsWith('data:image/svg+xml')) {
      try {
        const comma = trimmed.indexOf(',');
        const meta = trimmed.slice(0, comma);
        const body = trimmed.slice(comma + 1);
        const decoded = meta.includes(';base64') ? atob(body) : decodeURIComponent(body);
        const sanitized = sanitizeSvgMarkup(decoded);
        if (!sanitized.ok) return { ok: false, error: sanitized.reason };
        const safeUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sanitized.svg)}`;
        return { ok: true, dataUrl: safeUrl, blobId: null, fileName };
      } catch {
        return { ok: false, error: 'SVG inválido en Data URL.' };
      }
    }
    if (
      trimmed.startsWith('data:image/png;') ||
      trimmed.startsWith('data:image/jpeg;') ||
      trimmed.startsWith('data:image/webp;')
    ) {
      return { ok: true, dataUrl: trimmed, blobId: null, fileName };
    }
    return { ok: false, error: 'Formato de logo no soportado. Usa PNG, JPEG, WebP o SVG.' };
  }

  if (blobOrDataUrl.size > MAX_LOGO_BYTES) {
    return { ok: false, error: 'El archivo de logo excede el límite máximo de 5 MB.' };
  }

  if (!ALLOWED_LOGO_MIME.has(blobOrDataUrl.type)) {
    return { ok: false, error: 'Tipo de archivo no permitido. Usa PNG, JPEG, WebP o SVG.' };
  }

  const resolvedName = blobOrDataUrl instanceof File ? blobOrDataUrl.name : fileName;

  if (blobOrDataUrl.type === 'image/svg+xml') {
    const rawSvg = await blobOrDataUrl.text();
    const sanitized = sanitizeSvgMarkup(rawSvg);
    if (!sanitized.ok) {
      return { ok: false, error: sanitized.reason };
    }
    const cleanBlob = new Blob([sanitized.svg], { type: 'image/svg+xml;charset=utf-8' });
    const blobId = await saveLogoBlob(cleanBlob);
    const safeUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sanitized.svg)}`;
    return { ok: true, dataUrl: safeUrl, blobId, fileName: resolvedName };
  }

  const blobId = await saveLogoBlob(blobOrDataUrl);
  const dataUrl = await blobToDataUrl(blobOrDataUrl);
  return { ok: true, dataUrl, blobId, fileName: resolvedName };
}

export function applyInitialUrlParams(search: string): void {
  if (!search || search.length <= 1) return;
  const params = new URLSearchParams(search);
  const store = useQRStore.getState();

  const theme = params.get('theme');
  if (theme === 'dark' || theme === 'light') {
    store.setTheme(theme as AppTheme);
  }

  const validTabs: readonly PayloadTabId[] = [
    'url',
    'wifi',
    'whatsapp',
    'vcard',
    'bank',
    'calendar',
    'geo',
    'comms',
  ];
  const requestedTab = params.get('tab');
  let targetTab: PayloadTabId | null =
    requestedTab && validTabs.includes(requestedTab as PayloadTabId)
      ? (requestedTab as PayloadTabId)
      : null;

  const data = params.get('data') ?? params.get('url');
  if (data) {
    store.updateTabData('url', { text: data.slice(0, 2000) });
    if (!targetTab) targetTab = 'url';
  }

  const ssid = params.get('ssid');
  if (ssid) {
    const rawEnc = params.get('enc')?.toUpperCase() ?? 'WPA';
    const allowedEnc: readonly WifiEncryption[] = ['WPA', 'WPA2', 'SAE', 'WEP', 'nopass'];
    const encryption: WifiEncryption = allowedEnc.includes(rawEnc as WifiEncryption)
      ? (rawEnc as WifiEncryption)
      : 'WPA';
    store.updateTabData('wifi', {
      ssid: ssid.slice(0, 64),
      password: (params.get('pass') ?? '').slice(0, 128),
      encryption,
      hidden: params.get('hidden') === 'true',
    });
    if (!targetTab) targetTab = 'wifi';
  }

  const wa = params.get('wa');
  if (wa) {
    store.updateTabData('whatsapp', {
      phone: wa.replace(/\D/g, '').slice(0, 15),
      message: (params.get('msg') ?? '').slice(0, 500),
    });
    if (!targetTab) targetTab = 'whatsapp';
  }

  const cbu = params.get('cbu');
  const alias = params.get('alias');
  if (cbu || alias) {
    store.updateTabData('bank', {
      cbu: (cbu ?? '').replace(/\D/g, '').slice(0, 22),
      alias: (alias ?? '').slice(0, 40),
      titular: (params.get('titular') ?? '').slice(0, 120),
    });
    if (!targetTab) targetTab = 'bank';
  }

  const lat = params.get('lat');
  const lng = params.get('lng');
  if (lat && lng) {
    store.updateTabData('geo', { latitude: lat.slice(0, 24), longitude: lng.slice(0, 24) });
    if (!targetTab) targetTab = 'geo';
  }

  const frame = params.get('frame');
  const validFrames: readonly CtaFrameTemplate[] = [
    'none',
    'scan-me',
    'free-wifi',
    'view-menu',
    'pay-here',
    'schedule',
  ];
  if (frame && validFrames.includes(frame as CtaFrameTemplate)) {
    store.updateFrame({
      template: frame as CtaFrameTemplate,
      label: (params.get('label') ?? '').slice(0, 32),
    });
  }

  const presetId = params.get('preset');
  if (presetId) {
    const allPresets = [...BUILT_IN_PRESETS, ...store.customPresets];
    const matched = allPresets.find((item) => item.id === presetId);
    if (matched) {
      store.applyDesignPreset(matched);
    }
  }

  if (targetTab) {
    store.setActiveTab(targetTab);
  }
}

let bridgeInitialized = false;
let updateEventTimer: number | undefined;

export function initQRToolBridge(): void {
  if (typeof window === 'undefined' || bridgeInitialized) return;
  bridgeInitialized = true;

  const engine: QRToolEngineV3 = {
    version: '3.0.0',
    standards: ['ISO/IEC 18004', 'ISO 9241-110', 'ISA-101', 'ISO/IEC 27001'],

    getState: () => structuredClone(useQRStore.getState().project),

    loadState: (stateObj: unknown) => {
      const normalized = normalizeLegacyOrV3State(stateObj);
      if (!normalized) return false;
      useQRStore.getState().loadProjectState(normalized);
      return true;
    },

    importLogo: async (blobOrDataUrl, fileName) => {
      const result = await processLogoInput(blobOrDataUrl, fileName);
      if (!result.ok) {
        useQRStore.getState().showToast(result.error, 'error');
        return false;
      }
      useQRStore.getState().updateLogo({
        active: true,
        source: 'upload',
        dataUrl: result.dataUrl,
        logoBlobId: result.blobId,
        fileName: result.fileName,
        galleryIconId: null,
      });
      useQRStore
        .getState()
        .showToast('Logo importado. Nivel ECC H (30%) activado automáticamente.', 'success');
      return true;
    },

    removeLogo: () => {
      useQRStore.getState().removeLogo();
      useQRStore.getState().showToast('Logo removido del código QR.', 'info');
    },

    exportVectorSVG: async () => generatePureSvgString(useQRStore.getState().project, 1024),

    exportRasterBlob: async (resolution = 1024, format = 'png') => {
      const { blob } = await generateRasterQrBlob(
        useQRStore.getState().project,
        format,
        resolution,
      );
      return blob;
    },

    applyPreset: (presetId: string) => {
      const allPresets = [...BUILT_IN_PRESETS, ...useQRStore.getState().customPresets];
      const preset = allPresets.find((item) => item.id === presetId);
      if (!preset) return false;
      useQRStore.getState().applyDesignPreset(preset);
      return true;
    },
  };

  window.QRToolEngine = engine;

  window.addEventListener('tool:qr-import', (event: Event) => {
    const customEvent = event as CustomEvent<unknown>;
    if (!isRecord(customEvent.detail)) return;
    const detail = customEvent.detail as QRImportEventDetail;

    if (detail.state !== undefined) {
      engine.loadState(detail.state);
    }
    if (detail.logo !== undefined) {
      void engine.importLogo(detail.logo, detail.fileName);
    }
    if (typeof detail.data === 'string') {
      useQRStore.getState().updateTabData('url', { text: detail.data.slice(0, 4000) });
      useQRStore.getState().setActiveTab(detail.tab ?? 'url');
    }
    if (typeof detail.preset === 'string') {
      engine.applyPreset(detail.preset);
    }
  });

  useQRStore.subscribe((state, prev) => {
    if (state.project === prev.project) return;
    window.clearTimeout(updateEventTimer);
    updateEventTimer = window.setTimeout(() => {
      const diag = evaluateQrDiagnostics(state.project);
      const detail: QRUpdatedEventDetail = {
        version: '3.0.0',
        state: structuredClone(state.project),
        diagnostic: {
          minContrastRatio: diag.minContrastRatio,
          isContrastCompliant: diag.isContrastCompliant,
          isInvertedPolarity: diag.isInvertedPolarity,
          quietZoneModules: diag.quietZoneModules,
          effectiveEcc: diag.effectiveEcc,
        },
        timestamp: Date.now(),
      };
      window.dispatchEvent(new CustomEvent<QRUpdatedEventDetail>('tool:qr-updated', { detail }));
    }, 150);
  });
}
