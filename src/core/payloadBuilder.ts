import { validateCbuCvu } from './cbuValidator';
import {
  assertNever,
  type PayloadCompilationResult,
  type PayloadDataMap,
  type PayloadTabId,
  type PayloadValidationIssue,
} from './types';

export function escapeWifiField(text: string): string {
  return text.replace(/([\\;,":])/g, '\\$1');
}

function escapeVCardText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
}

function formatIcsDateTime(localIso: string): string {
  if (!localIso) return '';
  // Converts "2026-12-08T15:30" -> "20261208T153000"
  const clean = localIso.replace(/[-:]/g, '');
  return clean.length === 13 ? `${clean}00` : clean;
}

/**
 * Extracts latitude and longitude from Google Maps URLs containing @lat,lng or ?q=lat,lng / ?ll=lat,lng
 */
export function extractCoordsFromGoogleMapsUrl(
  rawUrl: string,
): { latitude: string; longitude: string } | null {
  const atMatch = /@(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/.exec(rawUrl);
  if (atMatch?.[1] && atMatch[2]) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: atMatch[1], longitude: atMatch[2] };
    }
  }

  const queryMatch = /[?&](?:q|ll|destination)=(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)/.exec(
    rawUrl,
  );
  if (queryMatch?.[1] && queryMatch[2]) {
    const lat = Number(queryMatch[1]);
    const lng = Number(queryMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: queryMatch[1], longitude: queryMatch[2] };
    }
  }

  const bangMatch = /!3d(-?\d{1,2}(?:\.\d+)?)!4d(-?\d{1,3}(?:\.\d+)?)/.exec(rawUrl);
  if (bangMatch?.[1] && bangMatch[2]) {
    const lat = Number(bangMatch[1]);
    const lng = Number(bangMatch[2]);
    if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { latitude: bangMatch[1], longitude: bangMatch[2] };
    }
  }

  return null;
}

export function compilePayload(
  activeTab: PayloadTabId,
  tabData: PayloadDataMap,
): PayloadCompilationResult {
  const issues: PayloadValidationIssue[] = [];

  switch (activeTab) {
    case 'url': {
      const text = tabData.url.text.trim();
      if (!text) {
        issues.push({
          field: 'url.text',
          message: 'Ingresa una URL o texto para generar el código QR.',
          severity: 'warning',
        });
      }
      const bytes = new TextEncoder().encode(text).length;
      if (bytes > 500) {
        issues.push({
          field: 'url.text',
          message: `Contenido denso (${bytes} bytes): considera acortar el texto para facilitar el escaneo.`,
          severity: 'warning',
        });
      }
      return {
        payload: text || ' ',
        issues,
        isValid: text.length > 0,
        summaryTitle: text ? text.slice(0, 60) : 'URL / Texto',
      };
    }

    case 'wifi': {
      const { ssid, encryption, password, hidden } = tabData.wifi;
      const cleanSsid = ssid.trim();
      if (!cleanSsid) {
        issues.push({
          field: 'wifi.ssid',
          message: 'El nombre de red (SSID) es obligatorio.',
          severity: 'error',
        });
      }
      if (
        (encryption === 'WPA' || encryption === 'WPA2' || encryption === 'SAE') &&
        password.length > 0 &&
        password.length < 8
      ) {
        issues.push({
          field: 'wifi.password',
          message: `${encryption} requiere al menos 8 caracteres de contraseña.`,
          severity: 'error',
        });
      }
      if (encryption === 'WEP' && password.length > 0 && password.length < 5) {
        issues.push({
          field: 'wifi.password',
          message: 'WEP requiere al menos 5 caracteres.',
          severity: 'error',
        });
      }
      // ISO/ZXing Wi-Fi schema uses WPA for WPA/WPA2 and SAE for WPA3-SAE
      const schemaType = encryption === 'WPA2' ? 'WPA' : encryption;
      const passSegment = encryption === 'nopass' ? '' : escapeWifiField(password);
      const payload = `WIFI:S:${escapeWifiField(cleanSsid)};T:${schemaType};P:${passSegment};H:${hidden ? 'true' : 'false'};;`;
      return {
        payload,
        issues,
        isValid: issues.every((i) => i.severity !== 'error'),
        summaryTitle: cleanSsid ? `Wi-Fi: ${cleanSsid}` : 'Wi-Fi',
      };
    }

    case 'whatsapp': {
      const { countryCode, phone, message } = tabData.whatsapp;
      const digits = `${countryCode}${phone}`.replace(/\D/g, '');
      const localDigits = phone.replace(/\D/g, '');
      if (!localDigits) {
        issues.push({
          field: 'whatsapp.phone',
          message: 'Ingresa un número de teléfono válido sin espacios.',
          severity: 'error',
        });
      } else if (digits.length < 8 || digits.length > 15) {
        issues.push({
          field: 'whatsapp.phone',
          message: 'El número internacional debe tener entre 8 y 15 dígitos.',
          severity: 'warning',
        });
      }
      const trimmedMsg = message.trim();
      const payload = trimmedMsg
        ? `https://wa.me/${digits}?text=${encodeURIComponent(trimmedMsg)}`
        : `https://wa.me/${digits}`;
      return {
        payload: digits ? payload : 'https://wa.me/',
        issues,
        isValid: localDigits.length > 0,
        summaryTitle: localDigits ? `WhatsApp: ${countryCode} ${localDigits}` : 'WhatsApp',
      };
    }

    case 'vcard': {
      const v = tabData.vcard;
      const first = v.firstName.trim();
      const last = v.lastName.trim();
      if (!first && !last) {
        issues.push({
          field: 'vcard.firstName',
          message: 'Ingresa al menos el nombre del contacto.',
          severity: 'error',
        });
      }
      if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) {
        issues.push({
          field: 'vcard.email',
          message: 'El formato del correo electrónico no parece válido.',
          severity: 'warning',
        });
      }
      const lines = [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `N:${escapeVCardText(last)};${escapeVCardText(first)};;;`,
        `FN:${escapeVCardText([first, last].filter(Boolean).join(' ') || 'Contacto')}`,
      ];
      if (v.company.trim()) lines.push(`ORG:${escapeVCardText(v.company.trim())}`);
      if (v.title.trim()) lines.push(`TITLE:${escapeVCardText(v.title.trim())}`);
      if (v.phone.trim()) lines.push(`TEL;TYPE=CELL,VOICE:${v.phone.trim()}`);
      if (v.email.trim()) lines.push(`EMAIL;TYPE=PREF,INTERNET:${v.email.trim()}`);
      if (v.address.trim()) lines.push(`ADR;TYPE=WORK:;;${escapeVCardText(v.address.trim())};;;;`);
      if (v.website.trim()) lines.push(`URL:${v.website.trim()}`);
      lines.push('END:VCARD');
      return {
        payload: lines.join('\n'),
        issues,
        isValid: issues.every((i) => i.severity !== 'error'),
        summaryTitle: `vCard: ${[first, last].filter(Boolean).join(' ') || 'Contacto'}`,
      };
    }

    case 'bank': {
      const b = tabData.bank;
      const cbuResult = validateCbuCvu(b.cbu);
      if (cbuResult.status === 'invalid' || cbuResult.status === 'incomplete') {
        issues.push({
          field: 'bank.cbu',
          message: cbuResult.message,
          severity: 'error',
        });
      }
      const cleanAlias = b.alias.trim().toUpperCase();
      const cleanPaymentLink = b.paymentLink.trim();
      if (
        cleanPaymentLink &&
        !cleanPaymentLink.startsWith('https://') &&
        !cleanPaymentLink.startsWith('http://')
      ) {
        issues.push({
          field: 'bank.paymentLink',
          message: 'El link de pago debe iniciar con https://',
          severity: 'warning',
        });
      }

      // If payment link is the only filled data, emit direct URL; otherwise structured Argentine transfer card
      if (cleanPaymentLink && !b.cbu && !cleanAlias && !b.titular) {
        return {
          payload: cleanPaymentLink,
          issues,
          isValid: issues.every((i) => i.severity !== 'error'),
          summaryTitle: `Pago: ${cleanPaymentLink.slice(0, 48)}`,
        };
      }

      const lines = ['TRANSFERENCIA BANCARIA'];
      if (cleanAlias) lines.push(`Alias: ${cleanAlias}`);
      if (b.cbu.trim()) lines.push(`${cbuResult.isCvu ? 'CVU' : 'CBU'}: ${b.cbu.replace(/\D/g, '')}`);
      if (b.titular.trim()) lines.push(`Titular: ${b.titular.trim()}`);
      if (b.cuit.trim()) lines.push(`CUIT/CUIL/DNI: ${b.cuit.trim()}`);
      if (b.entity.trim()) lines.push(`Entidad: ${b.entity.trim()}`);
      if (cleanPaymentLink) lines.push(`Link de Pago: ${cleanPaymentLink}`);

      return {
        payload: lines.join('\n'),
        issues,
        isValid: issues.every((i) => i.severity !== 'error') && lines.length > 1,
        summaryTitle: `Banco: ${cleanAlias || b.cbu || b.titular || 'Cuenta'}`,
      };
    }

    case 'calendar': {
      const c = tabData.calendar;
      if (!c.summary.trim()) {
        issues.push({
          field: 'calendar.summary',
          message: 'El título del evento es obligatorio.',
          severity: 'error',
        });
      }
      if (c.startDateTime && c.endDateTime && c.endDateTime < c.startDateTime) {
        issues.push({
          field: 'calendar.endDateTime',
          message: 'La fecha/hora de fin no puede ser anterior al inicio.',
          severity: 'error',
        });
      }
      const lines = ['BEGIN:VEVENT'];
      lines.push(`SUMMARY:${escapeVCardText(c.summary.trim() || 'Evento')}`);
      if (c.location.trim()) lines.push(`LOCATION:${escapeVCardText(c.location.trim())}`);
      if (c.startDateTime) lines.push(`DTSTART:${formatIcsDateTime(c.startDateTime)}`);
      if (c.endDateTime) lines.push(`DTEND:${formatIcsDateTime(c.endDateTime)}`);
      if (c.description.trim()) lines.push(`DESCRIPTION:${escapeVCardText(c.description.trim())}`);
      lines.push('END:VEVENT');
      return {
        payload: lines.join('\n'),
        issues,
        isValid: issues.every((i) => i.severity !== 'error'),
        summaryTitle: c.summary.trim() ? `Evento: ${c.summary.trim()}` : 'Evento Calendario',
      };
    }

    case 'geo': {
      const g = tabData.geo;
      const lat = Number(g.latitude);
      const lng = Number(g.longitude);
      const hasCoords = g.latitude.trim() !== '' && g.longitude.trim() !== '';
      if (!hasCoords) {
        issues.push({
          field: 'geo.latitude',
          message: 'Ingresa latitud y longitud o pega una URL de Google Maps.',
          severity: 'error',
        });
      } else if (Number.isNaN(lat) || lat < -90 || lat > 90 || Number.isNaN(lng) || lng < -180 || lng > 180) {
        issues.push({
          field: 'geo.latitude',
          message: 'Coordenadas fuera de rango (Lat: -90..90, Lng: -180..180).',
          severity: 'error',
        });
      }
      const payload = hasCoords ? `geo:${g.latitude.trim()},${g.longitude.trim()}` : 'geo:0,0';
      return {
        payload,
        issues,
        isValid: issues.every((i) => i.severity !== 'error'),
        summaryTitle: hasCoords ? `Geo: ${g.latitude.trim()}, ${g.longitude.trim()}` : 'Geolocalización',
      };
    }

    case 'comms': {
      const cm = tabData.comms;
      if (cm.channel === 'email') {
        const to = cm.emailTo.trim();
        if (!to) {
          issues.push({
            field: 'comms.emailTo',
            message: 'Ingresa una dirección de correo electrónico destinataria.',
            severity: 'error',
          });
        }
        const params = new URLSearchParams();
        if (cm.emailSubject.trim()) params.set('subject', cm.emailSubject.trim());
        if (cm.emailBody.trim()) params.set('body', cm.emailBody.trim());
        const qs = params.toString();
        return {
          payload: qs ? `mailto:${to}?${qs}` : `mailto:${to}`,
          issues,
          isValid: to.length > 0,
          summaryTitle: to ? `Email: ${to}` : 'Email',
        };
      }
      if (cm.channel === 'sms') {
        const phone = cm.smsPhone.trim();
        if (!phone) {
          issues.push({
            field: 'comms.smsPhone',
            message: 'Ingresa el número de destino para el SMS.',
            severity: 'error',
          });
        }
        return {
          payload: `SMSTO:${phone}:${cm.smsBody.trim()}`,
          issues,
          isValid: phone.length > 0,
          summaryTitle: phone ? `SMS: ${phone}` : 'SMS',
        };
      }
      if (cm.channel === 'tel') {
        const phone = cm.telPhone.trim();
        if (!phone) {
          issues.push({
            field: 'comms.telPhone',
            message: 'Ingresa el número de teléfono a marcar.',
            severity: 'error',
          });
        }
        return {
          payload: `tel:${phone}`,
          issues,
          isValid: phone.length > 0,
          summaryTitle: phone ? `Llamar: ${phone}` : 'Llamada',
        };
      }
      return assertNever(cm.channel);
    }

    default:
      return assertNever(activeTab);
  }
}
