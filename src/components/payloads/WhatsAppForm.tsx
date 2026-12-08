import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useQRStore } from '../../store/useQRStore';

const COUNTRY_CODES = [
  { code: '+54', country: 'Argentina' },
  { code: '+34', country: 'España' },
  { code: '+52', country: 'México' },
  { code: '+56', country: 'Chile' },
  { code: '+57', country: 'Colombia' },
  { code: '+51', country: 'Perú' },
  { code: '+598', country: 'Uruguay' },
  { code: '+595', country: 'Paraguay' },
  { code: '+591', country: 'Bolivia' },
  { code: '+593', country: 'Ecuador' },
  { code: '+58', country: 'Venezuela' },
  { code: '+55', country: 'Brasil' },
  { code: '+1', country: 'EE.UU. / Canadá' },
  { code: '+44', country: 'Reino Unido' },
  { code: '+49', country: 'Alemania' },
  { code: '+33', country: 'Francia' },
  { code: '+39', country: 'Italia' },
] as const;

export function WhatsAppForm() {
  const wa = useQRStore((s) => s.project.tabData.whatsapp);
  const updateTabData = useQRStore((s) => s.updateTabData);
  const [countryFilter, setCountryFilter] = useState('');

  const filteredCountries = useMemo(() => {
    const q = countryFilter.trim().toLowerCase();
    if (!q) return COUNTRY_CODES;
    return COUNTRY_CODES.filter(
      (item) => item.country.toLowerCase().includes(q) || item.code.includes(q),
    );
  }, [countryFilter]);

  return (
    <div role="tabpanel" id="panel-whatsapp" aria-labelledby="tab-whatsapp" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            htmlFor="wa-country-search"
            className="block text-sm font-semibold text-hmi-secondary"
          >
            Código de País (buscable)
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-hmi-muted"
              aria-hidden="true"
            />
            <input
              id="wa-country-search"
              type="text"
              value={countryFilter}
              onChange={(e) => setCountryFilter(e.target.value)}
              placeholder="Buscar país o prefijo..."
              className="hmi-input pl-9"
            />
          </div>
          <select
            id="wa-prefix"
            aria-label="Seleccionar código de país"
            value={wa.countryCode}
            onChange={(e) => updateTabData('whatsapp', { countryCode: e.target.value })}
            className="hmi-input cursor-pointer"
          >
            {filteredCountries.length === 0 ? (
              <option value={wa.countryCode}>{wa.countryCode} (Actual)</option>
            ) : (
              filteredCountries.map((c) => (
                <option key={`${c.code}-${c.country}`} value={c.code}>
                  {c.code} ({c.country})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label htmlFor="wa-number" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Número de Teléfono <span className="text-hmi-error">*</span>
          </label>
          <input
            id="wa-number"
            type="tel"
            inputMode="numeric"
            value={wa.phone}
            onChange={(e) =>
              updateTabData('whatsapp', { phone: e.target.value.replace(/\D/g, '') }, 'wa:phone')
            }
            placeholder="1123456789"
            className="hmi-input font-mono tabular-nums"
          />
          <p className="mt-1.5 text-xs text-hmi-muted">
            Sin ceros iniciales ni guiones. Ej: 91123456789
          </p>
        </div>
      </div>

      <div>
        <label htmlFor="wa-message" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
          Mensaje Pre-cargado (Opcional)
        </label>
        <textarea
          id="wa-message"
          rows={2}
          value={wa.message}
          onChange={(e) => updateTabData('whatsapp', { message: e.target.value }, 'wa:msg')}
          placeholder="Hola, quisiera consultar sobre..."
          className="hmi-input resize-y"
        />
      </div>
    </div>
  );
}
