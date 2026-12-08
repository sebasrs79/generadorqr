import { useQRStore } from '../../store/useQRStore';

export function VCardForm() {
  const v = useQRStore((s) => s.project.tabData.vcard);
  const updateTabData = useQRStore((s) => s.updateTabData);

  return (
    <div role="tabpanel" id="panel-vcard" aria-labelledby="tab-vcard" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="vc-first-name"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Nombre <span className="text-hmi-error">*</span>
          </label>
          <input
            id="vc-first-name"
            type="text"
            value={v.firstName}
            onChange={(e) => updateTabData('vcard', { firstName: e.target.value }, 'vc:first')}
            placeholder="Ej. Juan"
            className="hmi-input"
          />
        </div>
        <div>
          <label
            htmlFor="vc-last-name"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Apellido
          </label>
          <input
            id="vc-last-name"
            type="text"
            value={v.lastName}
            onChange={(e) => updateTabData('vcard', { lastName: e.target.value }, 'vc:last')}
            placeholder="Ej. Pérez"
            className="hmi-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="vc-company"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Empresa / Organización
          </label>
          <input
            id="vc-company"
            type="text"
            value={v.company}
            onChange={(e) => updateTabData('vcard', { company: e.target.value }, 'vc:company')}
            placeholder="Tech Innovations SA"
            className="hmi-input"
          />
        </div>
        <div>
          <label htmlFor="vc-title" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Cargo / Título
          </label>
          <input
            id="vc-title"
            type="text"
            value={v.title}
            onChange={(e) => updateTabData('vcard', { title: e.target.value }, 'vc:title')}
            placeholder="Ingeniero de Software"
            className="hmi-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="vc-phone" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Teléfono Móvil
          </label>
          <input
            id="vc-phone"
            type="tel"
            value={v.phone}
            onChange={(e) => updateTabData('vcard', { phone: e.target.value }, 'vc:phone')}
            placeholder="+54 9 11 2345 6789"
            className="hmi-input"
          />
        </div>
        <div>
          <label htmlFor="vc-email" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Correo Electrónico
          </label>
          <input
            id="vc-email"
            type="email"
            value={v.email}
            onChange={(e) => updateTabData('vcard', { email: e.target.value }, 'vc:email')}
            placeholder="contacto@empresa.com"
            className="hmi-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="vc-address"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Dirección
          </label>
          <input
            id="vc-address"
            type="text"
            value={v.address}
            onChange={(e) => updateTabData('vcard', { address: e.target.value }, 'vc:address')}
            placeholder="Av. Corrientes 1234, CABA"
            className="hmi-input"
          />
        </div>
        <div>
          <label
            htmlFor="vc-website"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Sitio Web
          </label>
          <input
            id="vc-website"
            type="url"
            value={v.website}
            onChange={(e) => updateTabData('vcard', { website: e.target.value }, 'vc:web')}
            placeholder="https://miportafolio.com"
            className="hmi-input"
          />
        </div>
      </div>
    </div>
  );
}
