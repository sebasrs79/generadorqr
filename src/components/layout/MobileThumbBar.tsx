import { Copy, Download, Eye } from 'lucide-react';

interface MobileThumbBarProps {
  onScrollPreview: () => void;
  onCopy: () => void;
  onDownload: () => void;
}

export function MobileThumbBar({
  onScrollPreview,
  onCopy,
  onDownload,
}: MobileThumbBarProps) {
  return (
    <nav
      aria-label="Acciones rápidas de zona de pulgar"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-hmi-border bg-hmi-surface/95 px-3 pt-2 backdrop-blur-md lg:hidden"
      style={{ paddingBottom: 'max(10px, env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="mx-auto grid max-w-[600px] grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onScrollPreview}
          className="hmi-interactive flex min-h-touch cursor-pointer flex-col items-center justify-center gap-0.5 rounded-hmi border border-hmi-border bg-hmi-elevated px-2 text-xs font-bold text-hmi-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          <span>Ver QR</span>
        </button>
        <button
          type="button"
          onClick={onCopy}
          className="hmi-interactive flex min-h-touch cursor-pointer flex-col items-center justify-center gap-0.5 rounded-hmi border border-hmi-border bg-hmi-elevated px-2 text-xs font-bold text-hmi-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          <span>Copiar</span>
        </button>
        <button
          type="button"
          onClick={onDownload}
          className="hmi-interactive flex min-h-touch cursor-pointer flex-col items-center justify-center gap-0.5 rounded-hmi bg-hmi-accent px-2 text-xs font-bold text-white hover:bg-hmi-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Descargar</span>
        </button>
      </div>
    </nav>
  );
}
