import { useRef, useState } from 'react';
import { Lock, Trash2, Upload } from 'lucide-react';
import { processLogoInput } from '../../core/bridge';
import { buildEmbeddedIconDataUrl, EMBEDDED_SVG_ICONS } from '../../core/presets';
import type { EmbeddedIconId, LogoCropShape } from '../../core/types';
import { isSafeHexColor } from '../../services/sanitizer';
import { useQRStore } from '../../store/useQRStore';

const CROP_OPTIONS: ReadonlyArray<{ id: LogoCropShape; label: string }> = [
  { id: 'square', label: 'Cuadrado' },
  { id: 'rounded', label: 'Redondeado' },
  { id: 'circle', label: 'Circular' },
];

export function LogoEngineSection() {
  const logo = useQRStore((s) => s.project.logo);
  const updateLogo = useQRStore((s) => s.updateLogo);
  const removeLogo = useQRStore((s) => s.removeLogo);
  const showToast = useQRStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    const result = await processLogoInput(file, file.name);
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    updateLogo({
      active: true,
      source: 'upload',
      dataUrl: result.dataUrl,
      logoBlobId: result.blobId,
      fileName: result.fileName,
      galleryIconId: null,
    });
    showToast('Logo cargado con éxito. ECC Nivel H (30%) bloqueado automáticamente.', 'success');
  };

  const handleSelectGalleryIcon = (iconId: EmbeddedIconId, label: string) => {
    const dataUrl = buildEmbeddedIconDataUrl(iconId, logo.galleryIconColor, logo.cropShape);
    updateLogo({
      active: true,
      source: 'gallery',
      logoBlobId: null,
      dataUrl,
      fileName: `icono-${iconId}.svg`,
      galleryIconId: iconId,
    });
    showToast(`Icono local "${label}" integrado. ECC Nivel H (30%) activado.`, 'success');
  };

  const handleIconColorChange = (hex: string) => {
    const nextDataUrl =
      logo.source === 'gallery' && logo.galleryIconId
        ? buildEmbeddedIconDataUrl(logo.galleryIconId, hex, logo.cropShape)
        : logo.dataUrl;
    updateLogo({
      galleryIconColor: hex,
      dataUrl: nextDataUrl,
    });
  };

  const handleCropChange = (cropShape: LogoCropShape) => {
    const nextDataUrl =
      logo.source === 'gallery' && logo.galleryIconId
        ? buildEmbeddedIconDataUrl(logo.galleryIconId, logo.galleryIconColor, cropShape)
        : logo.dataUrl;
    updateLogo({
      cropShape,
      dataUrl: nextDataUrl,
    });
  };

  return (
    <div className="space-y-4">
      {/* Drag & Drop File Upload */}
      <div
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handleFile(e.dataTransfer.files[0]);
        }}
        className={`relative rounded-hmi border-2 border-dashed p-5 text-center transition-colors ${
          dragging
            ? 'border-hmi-accent bg-indigo-500/10'
            : 'border-hmi-border bg-hmi-elevated hover:border-hmi-focus'
        }`}
      >
        <input
          ref={fileInputRef}
          id="logo-file-input"
          type="file"
          aria-label="Subir logotipo PNG, JPG, WebP o SVG"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          onChange={(e) => {
            void handleFile(e.target.files?.[0]);
            if (fileInputRef.current) fileInputRef.current.value = '';
          }}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <Upload className="mx-auto mb-2 h-7 w-7 text-hmi-accent" aria-hidden="true" />
        <p className="text-sm font-bold text-hmi-primary">
          Arrastra un logo o haz clic para subir
        </p>
        <p className="mt-1 text-xs text-hmi-muted">
          PNG, JPG, WebP o SVG saneado (máx. 5 MB • 100% local)
        </p>
      </div>

      {/* Active Logo Status Card */}
      {logo.active && (
        <div
          data-testid="active-logo-card"
          className="flex items-center justify-between gap-3 rounded-hmi border border-hmi-success/40 bg-emerald-500/10 p-3"
        >
          <div className="flex min-w-0 items-center gap-3">
            {logo.dataUrl && (
              <img
                src={logo.dataUrl}
                alt="Vista previa de logo activo"
                className="h-11 w-11 shrink-0 rounded-lg border border-hmi-border bg-white object-contain p-1"
              />
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-hmi-primary">{logo.fileName}</p>
              <p className="inline-flex items-center gap-1 text-xs font-semibold text-hmi-success">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                ECC Nivel H (30%) bloqueado automáticamente
              </p>
            </div>
          </div>
          <button
            type="button"
            id="btn-remove-logo"
            onClick={() => {
              removeLogo();
              showToast('Logo removido. Nivel ECC desbloqueado.', 'info');
            }}
            className="hmi-interactive inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-hmi-error/40 bg-red-500/10 px-3 text-xs font-bold text-hmi-error hover:bg-red-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Quitar
          </button>
        </div>
      )}

      {/* Embedded Local 10 SVG Icons Gallery */}
      <div className="space-y-2.5 rounded-hmi border border-hmi-border bg-hmi-elevated p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-hmi-secondary">
            Galería Local de Iconos SVG (Sin CDN)
          </span>
          <div className="flex items-center gap-2">
            <label htmlFor="picker-gallery-icon-color" className="text-xs text-hmi-muted">
              Color icono:
            </label>
            <input
              id="picker-gallery-icon-color"
              type="color"
              aria-label="Color de iconos SVG locales"
              value={logo.galleryIconColor}
              onChange={(e) => handleIconColorChange(e.target.value)}
              className="h-9 w-9 cursor-pointer rounded-md border border-hmi-border bg-transparent p-0.5"
            />
            <input
              id="hex-gallery-icon-color"
              type="text"
              maxLength={7}
              aria-label="HEX color de icono SVG"
              value={logo.galleryIconColor.toUpperCase()}
              onChange={(e) => {
                if (isSafeHexColor(e.target.value)) {
                  handleIconColorChange(e.target.value.toLowerCase());
                }
              }}
              className="hmi-input !min-h-[36px] w-24 !px-2 !py-1 font-mono text-xs uppercase tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {EMBEDDED_SVG_ICONS.map((icon) => {
            const isSelected = logo.active && logo.source === 'gallery' && logo.galleryIconId === icon.id;
            const thumbUrl = buildEmbeddedIconDataUrl(icon.id, logo.galleryIconColor, logo.cropShape);
            return (
              <button
                key={icon.id}
                type="button"
                data-testid={`gallery-icon-${icon.id}`}
                onClick={() => handleSelectGalleryIcon(icon.id, icon.label)}
                className={`hmi-interactive flex min-h-touch cursor-pointer flex-col items-center justify-center gap-1 rounded-hmi border p-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus ${
                  isSelected
                    ? 'border-hmi-accent bg-hmi-accent/15 text-hmi-primary ring-1 ring-hmi-accent'
                    : 'border-hmi-border bg-hmi-surface text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary'
                }`}
              >
                <img
                  src={thumbUrl}
                  alt={icon.label}
                  className="h-7 w-7 object-contain"
                />
                <span className="text-[11px] font-semibold leading-tight">{icon.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Crop Shape + Size + Halo Controls */}
      <div className="space-y-3">
        <div>
          <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-hmi-muted">
            Forma de Recorte del Logo
          </span>
          <div className="grid grid-cols-3 gap-2">
            {CROP_OPTIONS.map((opt) => {
              const active = logo.cropShape === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`logo-crop-${opt.id}`}
                  onClick={() => handleCropChange(opt.id)}
                  className={`hmi-interactive min-h-touch cursor-pointer rounded-hmi border text-xs font-bold ${
                    active
                      ? 'border-hmi-accent bg-hmi-accent text-white'
                      : 'border-hmi-border bg-hmi-elevated text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-hmi-secondary">
              <label htmlFor="range-logo-size">Tamaño del Logo</label>
              <span className="font-mono text-hmi-accent tabular-nums">
                {Math.round(logo.size * 100)}%
              </span>
            </div>
            <input
              id="range-logo-size"
              type="range"
              min={0.15}
              max={0.4}
              step={0.05}
              value={logo.size}
              onChange={(e) => updateLogo({ size: Number(e.target.value) })}
              className="h-8 w-full cursor-pointer accent-indigo-600"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold text-hmi-secondary">
              <label htmlFor="range-logo-halo">Halo / Margen de Respiro</label>
              <span className="font-mono text-hmi-accent tabular-nums">{logo.haloMargin} px</span>
            </div>
            <input
              id="range-logo-halo"
              type="range"
              min={0}
              max={16}
              step={1}
              value={logo.haloMargin}
              onChange={(e) => updateLogo({ haloMargin: Number(e.target.value) })}
              className="h-8 w-full cursor-pointer accent-indigo-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
