import { useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import type { WifiEncryption } from '../../core/types';
import { useQRStore } from '../../store/useQRStore';

export function WifiForm() {
  const wifi = useQRStore((s) => s.project.tabData.wifi);
  const updateTabData = useQRStore((s) => s.updateTabData);
  const [showPassword, setShowPassword] = useState(false);

  const isWpaTooShort =
    (wifi.encryption === 'WPA' || wifi.encryption === 'WPA2' || wifi.encryption === 'SAE') &&
    wifi.password.length > 0 &&
    wifi.password.length < 8;

  const isWepTooShort =
    wifi.encryption === 'WEP' && wifi.password.length > 0 && wifi.password.length < 5;

  return (
    <div role="tabpanel" id="panel-wifi" aria-labelledby="tab-wifi" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="wifi-ssid" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Nombre de Red (SSID) <span className="text-hmi-error">*</span>
          </label>
          <input
            id="wifi-ssid"
            type="text"
            value={wifi.ssid}
            onChange={(e) => updateTabData('wifi', { ssid: e.target.value }, 'wifi:ssid')}
            placeholder="Ej. Oficina_5G"
            className="hmi-input"
          />
        </div>

        <div>
          <label
            htmlFor="wifi-encryption"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Seguridad
          </label>
          <select
            id="wifi-encryption"
            value={wifi.encryption}
            onChange={(e) =>
              updateTabData('wifi', { encryption: e.target.value as WifiEncryption })
            }
            className="hmi-input cursor-pointer"
          >
            <option value="WPA">WPA / WPA2 (Estándar)</option>
            <option value="WPA2">WPA2 Personal</option>
            <option value="SAE">WPA3-SAE</option>
            <option value="WEP">WEP (Legado)</option>
            <option value="nopass">Abierta (Sin contraseña)</option>
          </select>
        </div>
      </div>

      {wifi.encryption !== 'nopass' && (
        <div>
          <label
            htmlFor="wifi-password"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Contraseña de Red
          </label>
          <div className="relative flex items-center">
            <input
              id="wifi-password"
              type={showPassword ? 'text' : 'password'}
              value={wifi.password}
              aria-invalid={isWpaTooShort || isWepTooShort}
              onChange={(e) => updateTabData('wifi', { password: e.target.value }, 'wifi:pass')}
              placeholder="Contraseña Wi-Fi"
              className="hmi-input pr-12"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
              className="absolute right-0 top-0 flex h-12 w-12 cursor-pointer items-center justify-center text-hmi-muted hover:text-hmi-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus"
            >
              {showPassword ? (
                <EyeOff className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Eye className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
          {(isWpaTooShort || isWepTooShort) && (
            <p className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold text-hmi-error">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {isWpaTooShort
                ? `${wifi.encryption} requiere al menos 8 caracteres para ser válida.`
                : 'WEP requiere al menos 5 caracteres.'}
            </p>
          )}
        </div>
      )}

      <label className="inline-flex min-h-touch cursor-pointer items-center gap-3 select-none">
        <input
          id="wifi-hidden"
          type="checkbox"
          checked={wifi.hidden}
          onChange={(e) => updateTabData('wifi', { hidden: e.target.checked })}
          className="h-5 w-5 cursor-pointer accent-indigo-600"
        />
        <span className="text-sm font-semibold text-hmi-primary">Red Oculta (Hidden SSID)</span>
      </label>
    </div>
  );
}
