import {
  CheckCircle2,
  Layers,
  QrCode,
  Redo2,
  ScanLine,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import type { AppView } from '../../core/types';
import { useQRStore } from '../../store/useQRStore';
import { ThemeToggle } from './ThemeToggle';

const VIEW_ITEMS: ReadonlyArray<{
  id: AppView;
  label: string;
  badge?: string;
}> = [
  { id: 'editor', label: 'Editor Studio' },
  { id: 'scanner', label: 'Escanear / Clonar', badge: 'Hito 3' },
  { id: 'batch', label: 'Modo Lote', badge: 'Hito 4' },
];

export function HeaderHMI() {
  const pastCount = useQRStore((s) => s.past.length);
  const futureCount = useQRStore((s) => s.future.length);
  const undo = useQRStore((s) => s.undo);
  const redo = useQRStore((s) => s.redo);
  const activeView = useQRStore((s) => s.activeView);
  const setActiveView = useQRStore((s) => s.setActiveView);

  return (
    <header className="w-full border-b border-hmi-border bg-hmi-surface">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Identity & Normative Badges */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-hmi border border-hmi-border bg-hmi-elevated text-hmi-accent">
              <QrCode className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-lg font-extrabold tracking-tight text-hmi-primary sm:text-xl">
                  Generador QR Pro
                </h1>
                <span className="inline-flex items-center rounded-full border border-hmi-border bg-hmi-elevated px-2.5 py-0.5 font-mono text-xs font-bold text-hmi-secondary">
                  v3.0
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 text-hmi-info">
                  <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  ISO/IEC 18004 • ISA-101
                </span>
                <span className="text-hmi-muted" aria-hidden="true">
                  •
                </span>
                <span className="inline-flex items-center gap-1 text-hmi-success">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  100% Client-Side
                </span>
              </div>
            </div>
          </div>

          {/* Global Undo / Redo + Theme Toggle */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={undo}
              disabled={pastCount === 0}
              aria-label="Deshacer último cambio (Ctrl+Z)"
              title={`Deshacer (Ctrl+Z) — ${pastCount} disponibles`}
              className="hmi-interactive inline-flex min-h-touch min-w-touch cursor-pointer items-center justify-center gap-1.5 rounded-hmi border border-hmi-border bg-hmi-elevated px-3 text-sm font-semibold text-hmi-primary hover:border-hmi-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">Deshacer</span>
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={futureCount === 0}
              aria-label="Rehacer cambio (Ctrl+Y)"
              title={`Rehacer (Ctrl+Y) — ${futureCount} disponibles`}
              className="hmi-interactive inline-flex min-h-touch min-w-touch cursor-pointer items-center justify-center gap-1.5 rounded-hmi border border-hmi-border bg-hmi-elevated px-3 text-sm font-semibold text-hmi-primary hover:border-hmi-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Redo2 className="h-4 w-4" aria-hidden="true" />
              <span className="hidden md:inline">Rehacer</span>
            </button>
            <ThemeToggle />
          </div>
        </div>

        {/* Integrated ViewTabs (U1: inside HeaderHMI) */}
        <nav aria-label="Vistas principales de la suite" className="w-full overflow-x-auto no-scrollbar">
          <div className="inline-flex min-w-full gap-1.5 rounded-hmi border border-hmi-border bg-hmi-base p-1 sm:min-w-0">
            {VIEW_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`hmi-interactive inline-flex min-h-touch flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus sm:flex-none ${
                    isActive
                      ? 'bg-hmi-accent text-white'
                      : 'text-hmi-secondary hover:bg-hmi-elevated hover:text-hmi-primary'
                  }`}
                >
                  {item.id === 'editor' && <QrCode className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  {item.id === 'scanner' && <ScanLine className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  {item.id === 'batch' && <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>{item.label}</span>
                  {item.badge && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'border border-hmi-border bg-hmi-surface text-hmi-muted'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </div>
    </header>
  );
}
