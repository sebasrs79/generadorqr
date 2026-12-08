import { useEffect, useRef } from 'react';
import { Layers, QrCode, ScanLine } from 'lucide-react';
import { applyInitialUrlParams } from './core/bridge';
import { assertNever } from './core/types';
import { HistoryPanel } from './components/history/HistoryPanel';
import { FooterHMI } from './components/layout/FooterHMI';
import { HeaderHMI } from './components/layout/HeaderHMI';
import { MobileThumbBar } from './components/layout/MobileThumbBar';
import { ToastHost } from './components/layout/ToastHost';
import { BankForm } from './components/payloads/BankForm';
import { CalendarForm } from './components/payloads/CalendarForm';
import { CommsForm } from './components/payloads/CommsForm';
import { GeoForm } from './components/payloads/GeoForm';
import { PayloadTabs } from './components/payloads/PayloadTabs';
import { UrlForm } from './components/payloads/UrlForm';
import { VCardForm } from './components/payloads/VCardForm';
import { WhatsAppForm } from './components/payloads/WhatsAppForm';
import { WifiForm } from './components/payloads/WifiForm';
import { DiagnosticsPanel } from './components/preview/DiagnosticsPanel';
import { ExportPanel } from './components/preview/ExportPanel';
import { LivePreview } from './components/preview/LivePreview';
import { StudioPanel } from './components/studio/StudioPanel';
import {
  archiveStateToHistory,
  copyQrPngToClipboard,
  exportQrAndDownload,
} from './services/exporter';
import {
  loadCustomPresets,
  loadHistoryRecords,
  loadUiPreferences,
} from './services/storage';
import { useQRStore } from './store/useQRStore';

function ActivePayloadForm() {
  const activeTab = useQRStore((s) => s.project.activeTab);
  switch (activeTab) {
    case 'url':
      return <UrlForm />;
    case 'wifi':
      return <WifiForm />;
    case 'whatsapp':
      return <WhatsAppForm />;
    case 'vcard':
      return <VCardForm />;
    case 'bank':
      return <BankForm />;
    case 'calendar':
      return <CalendarForm />;
    case 'geo':
      return <GeoForm />;
    case 'comms':
      return <CommsForm />;
    default:
      return assertNever(activeTab);
  }
}

export function App() {
  const activeView = useQRStore((s) => s.activeView);
  const setActiveView = useQRStore((s) => s.setActiveView);
  const previewSectionRef = useRef<HTMLElement | null>(null);

  // Hydrate IndexedDB preferences/history/presets and URL query params once on startup
  useEffect(() => {
    let active = true;
    const bootstrap = async () => {
      const [prefs, history, presets] = await Promise.all([
        loadUiPreferences(),
        loadHistoryRecords(),
        loadCustomPresets(),
      ]);
      if (!active) return;
      const store = useQRStore.getState();
      store.setTheme(prefs.theme);
      store.setExportFormat(prefs.lastExportFormat);
      store.setExportResolution(prefs.lastExportRes);
      store.setHistory(history);
      store.setCustomPresets(presets);
      applyInitialUrlParams(window.location.search);
    };
    void bootstrap();
    return () => {
      active = false;
    };
  }, []);

  // Global keyboard shortcuts for Undo / Redo (Ctrl+Z / Ctrl+Y / Ctrl+Shift+Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const key = e.key.toLowerCase();
      const target = e.target as HTMLElement | null;
      const isTextField =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable === true;

      if (key === 'z' && !e.shiftKey && !isTextField) {
        e.preventDefault();
        useQRStore.getState().undo();
      } else if ((key === 'y' || (key === 'z' && e.shiftKey)) && !isTextField) {
        e.preventDefault();
        useQRStore.getState().redo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleMobileDownload = async () => {
    const store = useQRStore.getState();
    try {
      await exportQrAndDownload(store.project, store.exportFormat, store.exportResolution);
      const updated = await archiveStateToHistory(store.project);
      store.setHistory(updated);
      store.showToast(`Descarga ${store.exportFormat.toUpperCase()} completada.`, 'success');
    } catch {
      store.showToast('Error al descargar el código QR.', 'error');
    }
  };

  const handleMobileCopy = async () => {
    const store = useQRStore.getState();
    try {
      const res = await copyQrPngToClipboard(store.project);
      if (res === 'unsupported') {
        store.showToast('Tu navegador no soporta copiado directo de imágenes.', 'warning');
      } else {
        const updated = await archiveStateToHistory(store.project);
        store.setHistory(updated);
        store.showToast('Código QR copiado al portapapeles.', 'success');
      }
    } catch {
      store.showToast('No se pudo copiar la imagen al portapapeles.', 'error');
    }
  };

  return (
    <div className="flex min-h-dvh w-full flex-col bg-hmi-base text-hmi-primary">
      <HeaderHMI />

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 sm:px-6">
        {activeView === 'editor' && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.9fr)]">
            {/* Left Column: 8 Payloads, Studio Controls, IndexedDB History */}
            <div className="min-w-0 space-y-5">
              <section aria-label="Contenido del Código QR" className="hmi-card p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between border-b border-hmi-border pb-3">
                  <h2 className="flex items-center gap-2 text-base font-bold text-hmi-primary">
                    <QrCode className="h-5 w-5 text-hmi-accent" aria-hidden="true" />
                    Contenido del Código (8 Tipos Validados)
                  </h2>
                </div>
                <div className="space-y-4">
                  <PayloadTabs />
                  <ActivePayloadForm />
                </div>
              </section>

              <StudioPanel />
              <HistoryPanel />
            </div>

            {/* Right Column: Sticky Live Preview, ISO/WCAG Diagnostics & Export */}
            <aside
              ref={previewSectionRef}
              aria-label="Visor óptico y exportación"
              className="min-w-0 lg:sticky lg:top-5"
            >
              <div className="hmi-card space-y-4 p-4 sm:p-5">
                <LivePreview />
                <DiagnosticsPanel />
                <ExportPanel />
              </div>
            </aside>
          </div>
        )}

        {activeView === 'scanner' && (
          <section className="hmi-card mx-auto max-w-2xl p-8 text-center">
            <ScanLine className="mx-auto h-10 w-10 text-hmi-accent" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-hmi-primary">
              Escanear / Clonar QR — Programado para Hito 3
            </h2>
            <p className="mt-2 text-sm text-hmi-secondary">
              Esta vista incorporará decodificación desde archivo, portapapeles (Ctrl+V) y cámara
              con sanitización AppSec e importación directa al editor en el Hito 3.
            </p>
            <button
              type="button"
              onClick={() => setActiveView('editor')}
              className="hmi-interactive mt-5 inline-flex min-h-touch cursor-pointer items-center justify-center rounded-hmi bg-hmi-accent px-5 text-sm font-bold text-white hover:bg-hmi-accent-hover"
            >
              Volver al Editor Studio
            </button>
          </section>
        )}

        {activeView === 'batch' && (
          <section className="hmi-card mx-auto max-w-2xl p-8 text-center">
            <Layers className="mx-auto h-10 w-10 text-hmi-accent" aria-hidden="true" />
            <h2 className="mt-3 text-lg font-bold text-hmi-primary">
              Modo Lote (CSV → ZIP) — Programado para Hito 4
            </h2>
            <p className="mt-2 text-sm text-hmi-secondary">
              La generación masiva en Web Worker, protección anti-CSV Injection y exportación PDF
              vectorial se implementarán en el Hito 4.
            </p>
            <button
              type="button"
              onClick={() => setActiveView('editor')}
              className="hmi-interactive mt-5 inline-flex min-h-touch cursor-pointer items-center justify-center rounded-hmi bg-hmi-accent px-5 text-sm font-bold text-white hover:bg-hmi-accent-hover"
            >
              Volver al Editor Studio
            </button>
          </section>
        )}
      </main>

      <FooterHMI />

      {activeView === 'editor' && (
        <MobileThumbBar
          onScrollPreview={() =>
            previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          onCopy={() => void handleMobileCopy()}
          onDownload={() => void handleMobileDownload()}
        />
      )}

      <ToastHost />
    </div>
  );
}

export default App;
