import { AlertCircle } from 'lucide-react';
import { useQRStore } from '../../store/useQRStore';

export function CalendarForm() {
  const cal = useQRStore((s) => s.project.tabData.calendar);
  const updateTabData = useQRStore((s) => s.updateTabData);

  const isDateOrderInvalid =
    Boolean(cal.startDateTime) && Boolean(cal.endDateTime) && cal.endDateTime < cal.startDateTime;

  return (
    <div role="tabpanel" id="panel-calendar" aria-labelledby="tab-calendar" className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="cal-summary"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Título del Evento <span className="text-hmi-error">*</span>
          </label>
          <input
            id="cal-summary"
            type="text"
            value={cal.summary}
            onChange={(e) => updateTabData('calendar', { summary: e.target.value }, 'cal:summary')}
            placeholder="Reunión de Lanzamiento"
            className="hmi-input"
          />
        </div>

        <div>
          <label
            htmlFor="cal-location"
            className="mb-1.5 block text-sm font-semibold text-hmi-secondary"
          >
            Ubicación / Lugar
          </label>
          <input
            id="cal-location"
            type="text"
            value={cal.location}
            onChange={(e) =>
              updateTabData('calendar', { location: e.target.value }, 'cal:location')
            }
            placeholder="Sala A / Google Meet"
            className="hmi-input"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="cal-start" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Inicio
          </label>
          <input
            id="cal-start"
            type="datetime-local"
            value={cal.startDateTime}
            onChange={(e) => updateTabData('calendar', { startDateTime: e.target.value })}
            className="hmi-input font-mono"
          />
        </div>
        <div>
          <label htmlFor="cal-end" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
            Fin
          </label>
          <input
            id="cal-end"
            type="datetime-local"
            value={cal.endDateTime}
            aria-invalid={isDateOrderInvalid}
            onChange={(e) => updateTabData('calendar', { endDateTime: e.target.value })}
            className="hmi-input font-mono"
          />
        </div>
      </div>

      {isDateOrderInvalid && (
        <p className="flex items-center gap-1.5 text-xs font-semibold text-hmi-error">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          La fecha/hora de fin no puede ser anterior al inicio del evento.
        </p>
      )}

      <div>
        <label htmlFor="cal-desc" className="mb-1.5 block text-sm font-semibold text-hmi-secondary">
          Descripción (Opcional)
        </label>
        <textarea
          id="cal-desc"
          rows={2}
          value={cal.description}
          onChange={(e) => updateTabData('calendar', { description: e.target.value }, 'cal:desc')}
          placeholder="Agenda o notas adicionales..."
          className="hmi-input resize-y"
        />
      </div>
    </div>
  );
}
