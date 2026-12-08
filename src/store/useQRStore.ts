import { create } from 'zustand';
import { compilePayload } from '../core/payloadBuilder';
import {
  createDefaultProjectState,
  type AppTheme,
  type AppView,
  type DesignPreset,
  type ExportFormat,
  type ExportResolution,
  type HistoryRecord,
  type PayloadDataMap,
  type PayloadTabId,
  type QRFrameConfig,
  type QRLogoConfig,
  type QRProjectState,
  type QRStyleConfig,
  type ToastMessage,
  type ToastSeverity,
} from '../core/types';

const MAX_UNDO_HISTORY = 40;
const TYPING_COALESCE_WINDOW_MS = 400;

let toastCounter = 0;

function cloneProject(state: QRProjectState): QRProjectState {
  return structuredClone(state);
}

function applyThemeToDom(theme: AppTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.remove('dark', 'light');
  root.classList.add(theme);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', theme === 'dark' ? '#090d16' : '#f1f5f9');
  }
}

export interface QRStoreState {
  project: QRProjectState;
  past: QRProjectState[];
  future: QRProjectState[];
  lastMutationKey: string | null;
  lastMutationAt: number;

  theme: AppTheme;
  activeView: AppView;
  exportFormat: ExportFormat;
  exportResolution: ExportResolution;
  toast: ToastMessage | null;
  history: HistoryRecord[];
  customPresets: DesignPreset[];
  opticalVerification: {
    status: 'idle' | 'verifying' | 'verified' | 'failed';
    decodedText: string | null;
    durationMs: number | null;
    errorMessage: string | null;
  };
  stressTest: {
    status: 'idle' | 'running' | 'passed' | 'failed';
    durationMs: number | null;
    message: string | null;
  };
  stressTestTriggerCount: number;

  setActiveTab: (tab: PayloadTabId) => void;
  updateTabData: <K extends PayloadTabId>(
    tab: K,
    patch: Partial<PayloadDataMap[K]>,
    coalesceKey?: string,
  ) => void;
  updateStyle: (patch: Partial<QRStyleConfig>, coalesceKey?: string) => void;
  updateFrame: (patch: Partial<QRFrameConfig>, coalesceKey?: string) => void;
  applyDesignPreset: (preset: DesignPreset) => void;
  updateLogo: (patch: Partial<QRLogoConfig>) => void;
  removeLogo: () => void;
  loadProjectState: (incoming: QRProjectState, recordHistory?: boolean) => void;
  resetProject: () => void;
  undo: () => void;
  redo: () => void;

  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  setActiveView: (view: AppView) => void;
  setExportFormat: (format: ExportFormat) => void;
  setExportResolution: (resolution: ExportResolution) => void;
  showToast: (text: string, severity?: ToastSeverity) => void;
  dismissToast: () => void;
  setHistory: (records: HistoryRecord[]) => void;
  setCustomPresets: (presets: DesignPreset[]) => void;
  setOpticalVerification: (next: QRStoreState['opticalVerification']) => void;
  setStressTest: (next: QRStoreState['stressTest']) => void;
  requestStressTest: () => void;
}

function pushUndoSnapshot(
  state: QRStoreState,
  nextProject: QRProjectState,
  coalesceKey?: string,
): Pick<QRStoreState, 'project' | 'past' | 'future' | 'lastMutationKey' | 'lastMutationAt'> {
  const now = Date.now();
  const shouldCoalesce =
    Boolean(coalesceKey) &&
    state.lastMutationKey === coalesceKey &&
    now - state.lastMutationAt < TYPING_COALESCE_WINDOW_MS &&
    state.past.length > 0;

  const nextPast = shouldCoalesce
    ? state.past
    : [...state.past.slice(-(MAX_UNDO_HISTORY - 1)), cloneProject(state.project)];

  return {
    project: nextProject,
    past: nextPast,
    future: [],
    lastMutationKey: coalesceKey ?? null,
    lastMutationAt: now,
  };
}

export const useQRStore = create<QRStoreState>((set) => ({
  project: createDefaultProjectState(),
  past: [],
  future: [],
  lastMutationKey: null,
  lastMutationAt: 0,

  theme: 'dark',
  activeView: 'editor',
  exportFormat: 'png',
  exportResolution: 1024,
  toast: null,
  history: [],
  customPresets: [],
  opticalVerification: {
    status: 'idle',
    decodedText: null,
    durationMs: null,
    errorMessage: null,
  },
  stressTest: {
    status: 'idle',
    durationMs: null,
    message: null,
  },
  stressTestTriggerCount: 0,

  setActiveTab: (tab) =>
    set((state) => {
      if (state.project.activeTab === tab) return state;
      const next = cloneProject(state.project);
      next.activeTab = tab;
      next.compiledPayload = compilePayload(tab, next.tabData).payload;
      return pushUndoSnapshot(state, next);
    }),

  updateTabData: (tab, patch, coalesceKey) =>
    set((state) => {
      const next = cloneProject(state.project);
      next.tabData[tab] = { ...next.tabData[tab], ...patch };
      if (next.activeTab === tab) {
        next.compiledPayload = compilePayload(tab, next.tabData).payload;
      }
      return pushUndoSnapshot(state, next, coalesceKey ?? `tab:${tab}`);
    }),

  updateStyle: (patch, coalesceKey) =>
    set((state) => {
      const next = cloneProject(state.project);
      next.style = { ...next.style, ...patch };
      if (next.logo.active) {
        next.style.errorLevel = 'H';
      }
      return pushUndoSnapshot(state, next, coalesceKey);
    }),

  updateFrame: (patch, coalesceKey) =>
    set((state) => {
      const next = cloneProject(state.project);
      next.frame = { ...next.frame, ...patch };
      return pushUndoSnapshot(state, next, coalesceKey);
    }),

  applyDesignPreset: (preset) =>
    set((state) => {
      const next = cloneProject(state.project);
      next.style = { ...next.style, ...preset.style };
      next.frame = { ...preset.frame };
      if (next.logo.active) {
        next.style.errorLevel = 'H';
      }
      return pushUndoSnapshot(state, next);
    }),

  updateLogo: (patch) =>
    set((state) => {
      const next = cloneProject(state.project);
      next.logo = { ...next.logo, ...patch };
      if (next.logo.active) {
        next.style.errorLevel = 'H';
      }
      return pushUndoSnapshot(state, next);
    }),

  removeLogo: () =>
    set((state) => {
      const next = cloneProject(state.project);
      next.logo = {
        ...next.logo,
        active: false,
        source: 'none',
        logoBlobId: null,
        dataUrl: '',
        fileName: '',
        galleryIconId: null,
      };
      return pushUndoSnapshot(state, next);
    }),

  loadProjectState: (incoming, recordHistory = true) =>
    set((state) => {
      const next = cloneProject(incoming);
      next.compiledPayload = compilePayload(next.activeTab, next.tabData).payload;
      if (next.logo.active) {
        next.style.errorLevel = 'H';
      }
      if (!recordHistory) {
        return {
          project: next,
          lastMutationKey: null,
          lastMutationAt: Date.now(),
        };
      }
      return pushUndoSnapshot(state, next);
    }),

  resetProject: () =>
    set((state) => {
      const next = createDefaultProjectState();
      return pushUndoSnapshot(state, next);
    }),

  undo: () =>
    set((state) => {
      if (state.past.length === 0) return state;
      const previous = state.past[state.past.length - 1];
      if (!previous) return state;
      return {
        project: cloneProject(previous),
        past: state.past.slice(0, -1),
        future: [cloneProject(state.project), ...state.future].slice(0, MAX_UNDO_HISTORY),
        lastMutationKey: null,
        lastMutationAt: 0,
      };
    }),

  redo: () =>
    set((state) => {
      if (state.future.length === 0) return state;
      const next = state.future[0];
      if (!next) return state;
      return {
        project: cloneProject(next),
        past: [...state.past, cloneProject(state.project)].slice(-MAX_UNDO_HISTORY),
        future: state.future.slice(1),
        lastMutationKey: null,
        lastMutationAt: 0,
      };
    }),

  setTheme: (theme) =>
    set(() => {
      applyThemeToDom(theme);
      return { theme };
    }),

  toggleTheme: () =>
    set((state) => {
      const next: AppTheme = state.theme === 'dark' ? 'light' : 'dark';
      applyThemeToDom(next);
      return { theme: next };
    }),

  setActiveView: (activeView) => set({ activeView }),
  setExportFormat: (exportFormat) => set({ exportFormat }),
  setExportResolution: (exportResolution) => set({ exportResolution }),

  showToast: (text, severity = 'info') =>
    set(() => {
      toastCounter += 1;
      return { toast: { id: toastCounter, text, severity } };
    }),

  dismissToast: () => set({ toast: null }),
  setHistory: (history) => set({ history }),
  setCustomPresets: (customPresets) => set({ customPresets }),
  setOpticalVerification: (opticalVerification) => set({ opticalVerification }),
  setStressTest: (stressTest) => set({ stressTest }),
  requestStressTest: () =>
    set((state) => ({
      stressTestTriggerCount: state.stressTestTriggerCount + 1,
      stressTest: {
        status: 'running',
        durationMs: null,
        message: 'Ejecutando desenfoque 3×3 y reducción de contraste (55%)...',
      },
    })),
}));
