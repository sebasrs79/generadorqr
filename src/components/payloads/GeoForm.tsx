import { CheckCircle2, MapPin } from 'lucide-react';
import { extractCoordsFromGoogleMapsUrl } from '../../core/payloadBuilder';
import { useQRStore } from '../../store/useQRStore';

export function GeoForm() {
  const geo = useQRStore((s) => s.project.tabData.geo);
  const updateTabData = useQRStore((s) => s.updateTabData);
  const showToast = useQRStore((s) => s.showToast);

  const handleMapsUrlChange = (raw: string) => {
    const extracted = extractCoordsFromGoogleMapsUrl(raw);
    if (extracted) {
      updateTabData('geo', {
        sourceUrl: raw,
        latitude: extracted.latitude,
        longitude: extracted.longitude,
      });
      showToast(`Coordenadas extraídas: ${extracted.latitude}, ${extracted.longitude}`, 'success');
    } else {
      updateTabData('geo', { sourceUrl: raw }, 'geo:url');
    }
  };

  const hasValidCoords =
    geo.latitude.trim() !== '' &&
    geo.longitude.trim() !== '' &&
    !Number.isNaN(Number(geo.latitude)) &&
    !Number.isNaN(Number(geo.longitude));

  return (
    <div role="tabpanel" id="panel-geo" aria-labelledby="tab-geo" className="space-y-4">
      <div>
        <label
          htmlFor="geo-maps-url"
          className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
        >
          Extractor Automático de Google Maps
        </label>
        <input
          id="geo-maps-url"
          type="url"
          value={geo.sourceUrl}
          onChange={(e) => handleMapsUrlChange(e.target.value)}
          placeholder="Pega una URL de Google Maps con @lat,lng o ?q=lat,lng..."
          className="hmi-input"
        />
        <p className="mt-1.5 text-xs text-hmi-muted">
          Detecta automáticamente formatos <code className="font-mono">@-34.6037,-58.3816</code> y{' '}
          <code className="font-mono">?q=-34.6037,-58.3816</code>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="geo-lat" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Latitud <span className="text-hmi-error">*</span>
          </label>
          <input
            id="geo-lat"
            type="text"
            inputMode="decimal"
            value={geo.latitude}
            onChange={(e) => updateTabData('geo', { latitude: e.target.value }, 'geo:lat')}
            placeholder="-34.603722"
            className="hmi-input font-mono tabular-nums"
          />
        </div>
        <div>
          <label htmlFor="geo-lng" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Longitud <span className="text-hmi-error">*</span>
          </label>
          <input
            id="geo-lng"
            type="text"
            inputMode="decimal"
            value={geo.longitude}
            onChange={(e) => updateTabData('geo', { longitude: e.target.value }, 'geo:lng')}
            placeholder="-58.381592"
            className="hmi-input font-mono tabular-nums"
          />
        </div>
      </div>

      {hasValidCoords && (
        <div className="flex items-center gap-2 rounded-lg border border-hmi-success/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-hmi-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="font-mono">
            geo:{geo.latitude.trim()},{geo.longitude.trim()}
          </span>
        </div>
      )}
    </div>
  );
}
