import { Mail, MessageSquare, Phone } from 'lucide-react';
import type { CommsChannel } from '../../core/types';
import { useQRStore } from '../../store/useQRStore';

const CHANNELS: ReadonlyArray<{ id: CommsChannel; label: string; Icon: typeof Mail }> = [
  { id: 'email', label: 'Email (mailto:)', Icon: Mail },
  { id: 'sms', label: 'SMS (SMSTO:)', Icon: MessageSquare },
  { id: 'tel', label: 'Llamada (tel:)', Icon: Phone },
];

export function CommsForm() {
  const comms = useQRStore((s) => s.project.tabData.comms);
  const updateTabData = useQRStore((s) => s.updateTabData);

  return (
    <div role="tabpanel" id="panel-comms" aria-labelledby="tab-comms" className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {CHANNELS.map(({ id, label, Icon }) => {
          const active = comms.channel === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => updateTabData('comms', { channel: id })}
              className={`hmi-interactive inline-flex min-h-touch cursor-pointer items-center justify-center gap-1.5 rounded-hmi border px-2 text-xs font-bold sm:text-sm ${
                active
                  ? 'border-hmi-accent bg-hmi-accent text-white'
                  : 'border-hmi-border bg-hmi-elevated text-hmi-secondary hover:border-hmi-focus hover:text-hmi-primary'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {comms.channel === 'email' && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="comms-email-to"
              className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
            >
              Destinatario <span className="text-hmi-error">*</span>
            </label>
            <input
              id="comms-email-to"
              type="email"
              value={comms.emailTo}
              onChange={(e) => updateTabData('comms', { emailTo: e.target.value }, 'comms:email')}
              placeholder="contacto@empresa.com"
              className="hmi-input"
            />
          </div>
          <div>
            <label
              htmlFor="comms-email-subject"
              className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
            >
              Asunto
            </label>
            <input
              id="comms-email-subject"
              type="text"
              value={comms.emailSubject}
              onChange={(e) =>
                updateTabData('comms', { emailSubject: e.target.value }, 'comms:subj')
              }
              placeholder="Consulta comercial"
              className="hmi-input"
            />
          </div>
          <div>
            <label
              htmlFor="comms-email-body"
              className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
            >
              Mensaje
            </label>
            <textarea
              id="comms-email-body"
              rows={2}
              value={comms.emailBody}
              onChange={(e) => updateTabData('comms', { emailBody: e.target.value }, 'comms:body')}
              placeholder="Cuerpo del correo..."
              className="hmi-input resize-y"
            />
          </div>
        </div>
      )}

      {comms.channel === 'sms' && (
        <div className="space-y-3">
          <div>
            <label
              htmlFor="comms-sms-phone"
              className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
            >
              Número de Teléfono <span className="text-hmi-error">*</span>
            </label>
            <input
              id="comms-sms-phone"
              type="tel"
              value={comms.smsPhone}
              onChange={(e) => updateTabData('comms', { smsPhone: e.target.value }, 'comms:sms')}
              placeholder="+5491123456789"
              className="hmi-input font-mono tabular-nums"
            />
          </div>
          <div>
            <label
              htmlFor="comms-sms-body"
              className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
            >
              Texto del SMS
            </label>
            <textarea
              id="comms-sms-body"
              rows={2}
              value={comms.smsBody}
              onChange={(e) => updateTabData('comms', { smsBody: e.target.value }, 'comms:smsbody')}
              placeholder="Mensaje corto..."
              className="hmi-input resize-y"
            />
          </div>
        </div>
      )}

      {comms.channel === 'tel' && (
        <div>
          <label
            htmlFor="comms-tel-phone"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Número para Llamar <span className="text-hmi-error">*</span>
          </label>
          <input
            id="comms-tel-phone"
            type="tel"
            value={comms.telPhone}
            onChange={(e) => updateTabData('comms', { telPhone: e.target.value }, 'comms:tel')}
            placeholder="+5491123456789"
            className="hmi-input font-mono tabular-nums"
          />
        </div>
      )}
    </div>
  );
}
