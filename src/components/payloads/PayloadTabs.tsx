import {
  Calendar,
  Contact,
  Landmark,
  Link2,
  MapPin,
  MessageCircle,
  PhoneCall,
  Wifi,
} from 'lucide-react';
import type { PayloadTabId } from '../../core/types';
import { useQRStore } from '../../store/useQRStore';

const TAB_DEFINITIONS: ReadonlyArray<{
  id: PayloadTabId;
  label: string;
  Icon: typeof Link2;
}> = [
  { id: 'url', label: 'URL / Texto', Icon: Link2 },
  { id: 'wifi', label: 'Wi-Fi', Icon: Wifi },
  { id: 'whatsapp', label: 'WhatsApp', Icon: MessageCircle },
  { id: 'vcard', label: 'vCard 3.0', Icon: Contact },
  { id: 'bank', label: 'Bancos (CBU)', Icon: Landmark },
  { id: 'calendar', label: 'Calendario', Icon: Calendar },
  { id: 'geo', label: 'Geolocalización', Icon: MapPin },
  { id: 'comms', label: 'Email / SMS / Tel', Icon: PhoneCall },
];

export function PayloadTabs() {
  const activeTab = useQRStore((s) => s.project.activeTab);
  const setActiveTab = useQRStore((s) => s.setActiveTab);

  return (
    <div className="w-full overflow-x-auto no-scrollbar pb-1 md:overflow-visible">
      <div
        role="tablist"
        aria-label="Tipos de contenido QR"
        className="inline-flex min-w-max gap-1.5 rounded-hmi border border-hmi-border bg-hmi-elevated p-1.5 md:flex md:w-full md:min-w-0 md:flex-wrap"
      >
        {TAB_DEFINITIONS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              id={`tab-${id}`}
              aria-selected={isActive}
              aria-controls={`panel-${id}`}
              onClick={() => setActiveTab(id)}
              className={`hmi-interactive inline-flex min-h-touch cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hmi-focus ${
                isActive
                  ? 'bg-hmi-accent text-white'
                  : 'text-hmi-secondary hover:bg-hmi-subtle hover:text-hmi-primary'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
