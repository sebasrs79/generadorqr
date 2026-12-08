import { createStore, get, set } from 'idb-keyval';
import type {
  DesignPreset,
  ExportedConfigV3,
  HistoryRecord,
  QRProjectState,
  UIPreferences,
} from '../core/types';
import {
  isValidExportedConfigV3,
  normalizeLegacyOrV3State,
  sanitizeDesignPresets,
} from './sanitizer';

const DB_STORE = createStore('qr-suite-v3-db', 'kv');

const KEY_HISTORY = 'history_records_v3';
const KEY_LOGO_BLOBS = 'logo_blobs_v3';
const KEY_CUSTOM_PRESETS = 'custom_presets_v3';
const KEY_UI_PREFS = 'ui_preferences_v3';
const KEY_LEGACY_MIGRATED = 'legacy_v2_migrated';
const LEGACY_LS_KEY = 'qr_tool_engine_history_v2';

const MAX_HISTORY_RECORDS = 100;
const MAX_JSON_IMPORT_BYTES = 10 * 1024 * 1024;

export const DEFAULT_UI_PREFERENCES: UIPreferences = {
  theme: 'dark',
  lastExportFormat: 'png',
  lastExportRes: 1024,
};

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo como Data URL.'));
      }
    };
    reader.onerror = () => reject(new Error('Error leyendo archivo local.'));
    reader.readAsDataURL(blob);
  });
}

export async function loadUiPreferences(): Promise<UIPreferences> {
  try {
    const saved = await get<Partial<UIPreferences>>(KEY_UI_PREFS, DB_STORE);
    return {
      theme: saved?.theme === 'light' ? 'light' : 'dark',
      lastExportFormat: saved?.lastExportFormat ?? 'png',
      lastExportRes: saved?.lastExportRes ?? 1024,
    };
  } catch {
    return DEFAULT_UI_PREFERENCES;
  }
}

export async function saveUiPreferences(prefs: Partial<UIPreferences>): Promise<void> {
  try {
    const current = await loadUiPreferences();
    await set(KEY_UI_PREFS, { ...current, ...prefs }, DB_STORE);
  } catch {
    // Non-fatal in private browsing environments with restricted storage
  }
}

export async function saveLogoBlob(blob: Blob): Promise<string> {
  const id = `logo_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const map = (await get<Record<string, Blob>>(KEY_LOGO_BLOBS, DB_STORE)) ?? {};
  map[id] = blob;
  await set(KEY_LOGO_BLOBS, map, DB_STORE);
  return id;
}

export async function getLogoBlob(logoBlobId: string): Promise<Blob | undefined> {
  const map = await get<Record<string, Blob>>(KEY_LOGO_BLOBS, DB_STORE);
  return map?.[logoBlobId];
}

export async function hydrateLogoFromStorage(state: QRProjectState): Promise<QRProjectState> {
  if (!state.logo.active || state.logo.dataUrl || !state.logo.logoBlobId) {
    return state;
  }
  const blob = await getLogoBlob(state.logo.logoBlobId);
  if (!blob) return state;
  const dataUrl = await blobToDataUrl(blob);
  return {
    ...state,
    logo: {
      ...state.logo,
      dataUrl,
    },
  };
}

async function pruneOrphanLogoBlobs(records: HistoryRecord[]): Promise<void> {
  try {
    const map = await get<Record<string, Blob>>(KEY_LOGO_BLOBS, DB_STORE);
    if (!map) return;
    const activeIds = new Set<string>();
    for (const rec of records) {
      if (rec.state.logo.logoBlobId) {
        activeIds.add(rec.state.logo.logoBlobId);
      }
    }
    const nextMap: Record<string, Blob> = {};
    for (const [id, blob] of Object.entries(map)) {
      if (activeIds.has(id)) {
        nextMap[id] = blob;
      }
    }
    await set(KEY_LOGO_BLOBS, nextMap, DB_STORE);
  } catch {
    // Best-effort cleanup
  }
}

export async function migrateLegacyV2HistoryIfNeeded(): Promise<void> {
  try {
    const already = await get<boolean>(KEY_LEGACY_MIGRATED, DB_STORE);
    if (already) return;
    const raw = localStorage.getItem(LEGACY_LS_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const existing = (await get<HistoryRecord[]>(KEY_HISTORY, DB_STORE)) ?? [];
        const migrated: HistoryRecord[] = [];
        for (const item of parsed) {
          if (typeof item !== 'object' || item === null) continue;
          const rec = item as Record<string, unknown>;
          const normalized = normalizeLegacyOrV3State(rec.state);
          if (!normalized) continue;
          migrated.push({
            id: typeof rec.id === 'string' ? rec.id : `legacy_${Date.now()}_${migrated.length}`,
            createdAt: Date.now() - migrated.length * 1000,
            title: typeof rec.title === 'string' ? rec.title.slice(0, 80) : 'QR Migrado v2',
            type: normalized.activeTab,
            thumbnailBlob: null,
            state: normalized,
          });
        }
        if (migrated.length > 0) {
          await set(KEY_HISTORY, [...existing, ...migrated].slice(0, MAX_HISTORY_RECORDS), DB_STORE);
        }
      }
    }
    await set(KEY_LEGACY_MIGRATED, true, DB_STORE);
  } catch {
    // Ignore storage migration errors gracefully
  }
}

export async function loadHistoryRecords(): Promise<HistoryRecord[]> {
  try {
    await migrateLegacyV2HistoryIfNeeded();
    const records = await get<HistoryRecord[]>(KEY_HISTORY, DB_STORE);
    return Array.isArray(records) ? records : [];
  } catch {
    return [];
  }
}

export async function saveHistoryRecord(record: HistoryRecord): Promise<HistoryRecord[]> {
  const current = await loadHistoryRecords();
  // Avoid duplicating large base64 inside history if already stored as Blob
  const compactState: QRProjectState = record.state.logo.logoBlobId
    ? {
        ...record.state,
        logo: { ...record.state.logo, dataUrl: '' },
      }
    : record.state;

  const entry: HistoryRecord = {
    ...record,
    title: record.title.slice(0, 80),
    state: compactState,
  };

  const next = [entry, ...current].slice(0, MAX_HISTORY_RECORDS);
  await set(KEY_HISTORY, next, DB_STORE);
  return next;
}

export async function deleteHistoryRecord(id: string): Promise<HistoryRecord[]> {
  const current = await loadHistoryRecords();
  const next = current.filter((item) => item.id !== id);
  await set(KEY_HISTORY, next, DB_STORE);
  await pruneOrphanLogoBlobs(next);
  return next;
}

export async function clearHistoryRecords(): Promise<HistoryRecord[]> {
  await set(KEY_HISTORY, [], DB_STORE);
  await set(KEY_LOGO_BLOBS, {}, DB_STORE);
  return [];
}

export async function loadCustomPresets(): Promise<DesignPreset[]> {
  try {
    const raw = await get<unknown>(KEY_CUSTOM_PRESETS, DB_STORE);
    return sanitizeDesignPresets(raw);
  } catch {
    return [];
  }
}

export async function saveCustomPresets(presets: DesignPreset[]): Promise<DesignPreset[]> {
  await set(KEY_CUSTOM_PRESETS, presets, DB_STORE);
  return presets;
}

export function serializeConfigToJson(
  state: QRProjectState,
  customPresets: DesignPreset[],
): string {
  const payload: ExportedConfigV3 = {
    app: 'Generador-QR-Suite-Pro',
    schemaVersion: 3,
    exportedAt: new Date().toISOString(),
    state,
    customPresets,
  };
  return JSON.stringify(payload, null, 2);
}

export function parseConfigFromJson(
  rawJson: string,
): { ok: true; state: QRProjectState; customPresets: DesignPreset[] } | { ok: false; error: string } {
  if (rawJson.length > MAX_JSON_IMPORT_BYTES) {
    return { ok: false, error: 'El archivo JSON excede el límite permitido (10 MB).' };
  }
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isValidExportedConfigV3(parsed)) {
      return {
        ok: false,
        error: 'El archivo JSON no corresponde a una configuración válida de Generador QR Pro v3.',
      };
    }
    const normalized = normalizeLegacyOrV3State(parsed.state);
    if (!normalized) {
      return { ok: false, error: 'No se pudo validar el estado interno del archivo JSON.' };
    }
    const presets = sanitizeDesignPresets(parsed.customPresets ?? []);
    return { ok: true, state: normalized, customPresets: presets };
  } catch {
    return { ok: false, error: 'El archivo seleccionado no contiene JSON válido.' };
  }
}
