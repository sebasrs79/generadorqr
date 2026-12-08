import { Moon, Sun } from 'lucide-react';
import { saveUiPreferences } from '../../services/storage';
import { useQRStore } from '../../store/useQRStore';

export function ThemeToggle() {
  const theme = useQRStore((s) => s.theme);
  const toggleTheme = useQRStore((s) => s.toggleTheme);

  const handleToggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    void saveUiPreferences({ theme: next });
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro HMI'}
      title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro HMI'}
      className="hmi-interactive inline-flex min-h-touch min-w-touch cursor-pointer items-center justify-center gap-2 rounded-hmi border border-hmi-border bg-hmi-elevated px-3.5 text-sm font-semibold text-hmi-primary hover:border-hmi-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
    >
      {theme === 'dark' ? (
        <>
          <Sun className="h-4 w-4 text-hmi-warning" aria-hidden="true" />
          <span className="hidden sm:inline">Claro</span>
        </>
      ) : (
        <>
          <Moon className="h-4 w-4 text-hmi-accent" aria-hidden="true" />
          <span className="hidden sm:inline">Oscuro HMI</span>
        </>
      )}
    </button>
  );
}
