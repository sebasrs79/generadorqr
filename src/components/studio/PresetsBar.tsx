import { useState } from 'react';
import { BookmarkPlus, Sparkles, Trash2 } from 'lucide-react';
import { BUILT_IN_PRESETS } from '../../core/presets';
import type { DesignPreset } from '../../core/types';
import { saveCustomPresets } from '../../services/storage';
import { useQRStore } from '../../store/useQRStore';

export function PresetsBar() {
  const project = useQRStore((s) => s.project);
  const customPresets = useQRStore((s) => s.customPresets);
  const applyDesignPreset = useQRStore((s) => s.applyDesignPreset);
  const setCustomPresets = useQRStore((s) => s.setCustomPresets);
  const showToast = useQRStore((s) => s.showToast);

  const [presetName, setPresetName] = useState('');

  const handleApply = (preset: DesignPreset) => {
    applyDesignPreset(preset);
    showToast(`Preset "${preset.name}" aplicado sin modificar tu contenido.`, 'success');
  };

  const handleSaveCustom = async () => {
    const cleanName = presetName.trim().slice(0, 40);
    if (cleanName.length < 2) {
      showToast('Ingresa un nombre de al menos 2 caracteres para el preset.', 'warning');
      return;
    }

    const s = project.style;
    const primary = s.colorMode === 'solid' ? s.dotColor : s.gradColor1;
    const secondary = s.colorMode === 'solid' ? s.cornerSquareColor : s.gradColor2;
    const bg = s.transparentBg ? '#94a3b8' : s.bgColor;

    const newPreset: DesignPreset = {
      id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      isBuiltIn: false,
      style: {
        dotShape: s.dotShape,
        colorMode: s.colorMode,
        dotColor: s.dotColor,
        gradColor1: s.gradColor1,
        gradColor2: s.gradColor2,
        gradAngle: s.gradAngle,
        cornerSquareShape: s.cornerSquareShape,
        cornerSquareColor: s.cornerSquareColor,
        cornerDotShape: s.cornerDotShape,
        cornerDotColor: s.cornerDotColor,
        bgColor: s.bgColor,
        transparentBg: s.transparentBg,
      },
      frame: { ...project.frame },
      previewColors: [primary, secondary, bg],
    };

    try {
      const next = [newPreset, ...customPresets];
      const saved = await saveCustomPresets(next);
      setCustomPresets(saved);
      setPresetName('');
      showToast(`Preset propio "${cleanName}" guardado en IndexedDB.`, 'success');
    } catch {
      showToast('No se pudo guardar el preset personalizado.', 'error');
    }
  };

  const handleDeleteCustom = async (id: string, name: string) => {
    const next = customPresets.filter((item) => item.id !== id);
    const saved = await saveCustomPresets(next);
    setCustomPresets(saved);
    showToast(`Preset "${name}" eliminado.`, 'info');
  };

  return (
    <section aria-label="Presets de diseño profesional" className="hmi-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-hmi-border pb-3">
        <h3 className="flex items-center gap-2 text-sm font-bold text-hmi-primary">
          <Sparkles className="h-4 w-4 text-hmi-accent" aria-hidden="true" />
          Presets de Diseño (1 Clic)
        </h3>
        <span className="font-mono text-xs text-hmi-muted tabular-nums">
          {BUILT_IN_PRESETS.length} Pro + {customPresets.length} Propios
        </span>
      </div>

      {/* 10 Built-in Professional Presets */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
        {BUILT_IN_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            data-testid={`preset-card-${preset.id}`}
            onClick={() => handleApply(preset)}
            className="hmi-interactive flex min-h-touch cursor-pointer flex-col items-start justify-between gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated p-2.5 text-left hover:border-hmi-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
          >
            <div className="flex items-center gap-1">
              {preset.previewColors.map((hex, idx) => (
                <span
                  key={`${preset.id}-${idx}`}
                  className="h-3.5 w-3.5 rounded-full border border-hmi-border"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <span className="line-clamp-1 text-xs font-bold text-hmi-primary">{preset.name}</span>
          </button>
        ))}
      </div>

      {/* Save Current Style as Custom Preset in IndexedDB */}
      <div className="mt-4 flex flex-col gap-2 border-t border-hmi-border pt-3 sm:flex-row">
        <input
          id="input-custom-preset-name"
          type="text"
          maxLength={40}
          value={presetName}
          onChange={(e) => setPresetName(e.target.value)}
          placeholder="Nombre de tu preset personalizado..."
          className="hmi-input flex-1 text-sm"
        />
        <button
          type="button"
          id="btn-save-custom-preset"
          onClick={() => void handleSaveCustom()}
          className="hmi-interactive inline-flex min-h-touch shrink-0 cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated px-4 text-xs font-bold text-hmi-primary hover:border-hmi-focus sm:text-sm"
        >
          <BookmarkPlus className="h-4 w-4 text-hmi-accent" aria-hidden="true" />
          <span>Guardar Preset</span>
        </button>
      </div>

      {/* Custom Presets List */}
      {customPresets.length > 0 && (
        <div className="mt-3 space-y-2">
          <div className="text-[11px] font-bold uppercase tracking-wide text-hmi-muted">
            Tus Presets Guardados (IndexedDB)
          </div>
          <div data-testid="custom-presets-list" className="flex flex-wrap gap-2">
            {customPresets.map((preset) => (
              <div
                key={preset.id}
                data-testid={`custom-preset-${preset.id}`}
                className="inline-flex items-center gap-1 rounded-hmi border border-hmi-border bg-hmi-elevated p-1 pl-2.5"
              >
                <button
                  type="button"
                  onClick={() => handleApply(preset)}
                  className="hmi-interactive inline-flex min-h-[38px] cursor-pointer items-center gap-2 pr-1 text-xs font-bold text-hmi-primary hover:text-hmi-accent"
                >
                  <span
                    className="h-3 w-3 rounded-full border border-hmi-border"
                    style={{ backgroundColor: preset.previewColors[0] }}
                  />
                  <span>{preset.name}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handleDeleteCustom(preset.id, preset.name)}
                  aria-label={`Eliminar preset ${preset.name}`}
                  className="hmi-interactive inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-hmi-muted hover:bg-red-500/15 hover:text-hmi-error"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
