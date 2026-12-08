import {
  createDefaultProjectState,
  type ColorMode,
  type CornerDotShape,
  type CornerSquareShape,
  type CtaFrameTemplate,
  type DesignPreset,
  type DotShape,
  type ErrorCorrectionLevel,
  type ExportedConfigV3,
  type LogoCropShape,
  type PayloadTabId,
  type QRProjectState,
  type ScanInspectionResult,
  type WifiEncryption,
} from '../core/types';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const UNSAFE_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CSV_FORMULA_PREFIX_RE = /^[\t\r=+\-@]/;
const WINDOWS_RESERVED_NAME_RE = /^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\..*)?$/i;

const VALID_TABS = new Set<PayloadTabId>([
  'url',
  'wifi',
  'whatsapp',
  'vcard',
  'bank',
  'calendar',
  'geo',
  'comms',
]);

const VALID_DOT_SHAPES = new Set<DotShape>([
  'rounded',
  'dots',
  'classy',
  'classy-rounded',
  'square',
  'extra-rounded',
]);

const VALID_CORNER_SQUARES = new Set<CornerSquareShape>(['extra-rounded', 'dot', 'square']);
const VALID_CORNER_DOTS = new Set<CornerDotShape>(['dot', 'square']);
const VALID_COLOR_MODES = new Set<ColorMode>(['solid', 'linear', 'radial']);
const VALID_ECC = new Set<ErrorCorrectionLevel>(['L', 'M', 'Q', 'H']);
const VALID_CROP_SHAPES = new Set<LogoCropShape>(['square', 'rounded', 'circle']);
const VALID_FRAMES = new Set<CtaFrameTemplate>([
  'none',
  'scan-me',
  'free-wifi',
  'view-menu',
  'pay-here',
  'schedule',
]);
const VALID_WIFI_ENC = new Set<WifiEncryption>(['WPA', 'WPA2', 'SAE', 'WEP', 'nopass']);

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function hasUnsafeKeys(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(hasUnsafeKeys);
  }
  if (!isRecord(value)) {
    return false;
  }
  for (const key of Object.keys(value)) {
    if (UNSAFE_OBJECT_KEYS.has(key)) {
      return true;
    }
    if (hasUnsafeKeys(value[key])) {
      return true;
    }
  }
  return false;
}

export function isSafeHexColor(value: unknown): value is string {
  return typeof value === 'string' && HEX_COLOR_RE.test(value.trim());
}

export function sanitizeHexColor(value: unknown, fallback: string): string {
  return isSafeHexColor(value) ? value.trim().toLowerCase() : fallback;
}

function asString(value: unknown, fallback = '', maxLength = 4000): string {
  if (typeof value !== 'string') return fallback;
  return value.slice(0, maxLength);
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asClampedNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

export function sanitizeSvgMarkup(
  rawSvg: string,
): { ok: true; svg: string } | { ok: false; reason: string } {
  const parser = new DOMParser();
  const doc = parser.parseFromString(rawSvg, 'image/svg+xml');
  const parseError = doc.querySelector('parsererror');
  if (parseError || !doc.documentElement || doc.documentElement.tagName.toLowerCase() !== 'svg') {
    return { ok: false, reason: 'El archivo SVG no es un documento XML válido.' };
  }

  const forbiddenTags = ['script', 'foreignObject', 'iframe', 'object', 'embed', 'applet', 'meta'];
  for (const tag of forbiddenTags) {
    const nodes = doc.querySelectorAll(tag);
    nodes.forEach((node) => node.remove());
  }

  const allElements = doc.querySelectorAll('*');
  allElements.forEach((el) => {
    const attrs = Array.from(el.attributes);
    for (const attr of attrs) {
      const name = attr.name.toLowerCase();
      const val = attr.value.trim().toLowerCase();
      if (name.startsWith('on')) {
        el.removeAttribute(attr.name);
        continue;
      }
      if (name === 'href' || name === 'xlink:href' || name === 'src') {
        const isInternalRef = val.startsWith('#');
        const isSafeInlineRaster =
          val.startsWith('data:image/png;') ||
          val.startsWith('data:image/jpeg;') ||
          val.startsWith('data:image/webp;');
        if (!isInternalRef && !isSafeInlineRaster) {
          el.removeAttribute(attr.name);
        }
      }
      if (name === 'style' && (val.includes('url(') || val.includes('expression(') || val.includes('javascript:'))) {
        el.removeAttribute(attr.name);
      }
    }
  });

  const serializer = new XMLSerializer();
  return { ok: true, svg: serializer.serializeToString(doc.documentElement) };
}

export function hasCsvFormulaPrefix(cell: string): boolean {
  return CSV_FORMULA_PREFIX_RE.test(cell.trimStart());
}

export function neutralizeCsvCell(cell: string): string {
  const trimmed = cell.replace(/\r?\n/g, ' ');
  return hasCsvFormulaPrefix(trimmed) ? `'${trimmed}` : trimmed;
}

export function sanitizeBatchFilename(raw: string, fallbackIndex: number): string {
  let clean = raw
    .normalize('NFKD')
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\.\.+/g, '_')
    .replace(/[\\/]/g, '_')
    .replace(/[<>:"|?*]/g, '_')
    .replace(/^[\t\r=+\-@]+/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^[._-]+|[._-]+$/g, '')
    .slice(0, 80);

  if (!clean || WINDOWS_RESERVED_NAME_RE.test(clean)) {
    clean = `qr-${String(fallbackIndex + 1).padStart(3, '0')}`;
  }
  return clean;
}

export function classifyScannedPayload(
  rawText: string,
  source: 'file' | 'clipboard' | 'camera' = 'file',
): ScanInspectionResult {
  const trimmed = rawText.trim();
  const lower = trimmed.toLowerCase();
  const timestamp = Date.now();

  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('file:') ||
    lower.startsWith('blob:')
  ) {
    const scheme = lower.split(':')[0] ?? 'unknown';
    return {
      rawText,
      detectedTab: 'url',
      parsedFields: { url: { text: rawText } },
      scheme,
      riskLevel: 'danger',
      riskReason: `Esquema potencialmente malicioso detectado (${scheme}:). Contenido bloqueado para ejecución y mostrado solo como texto plano seguro.`,
      source,
      timestamp,
    };
  }

  if (trimmed.toUpperCase().startsWith('TRANSFERENCIA BANCARIA')) {
    const getBankLine = (label: string): string => {
      const re = new RegExp(`^${label}:\\s*(.*)$`, 'im');
      return re.exec(trimmed)?.[1]?.trim() ?? '';
    };
    return {
      rawText,
      detectedTab: 'bank',
      parsedFields: {
        bank: {
          alias: getBankLine('Alias'),
          cbu: (getBankLine('CBU') || getBankLine('CVU') || getBankLine('CBU/CVU')).replace(/\D/g, '').slice(0, 22),
          titular: getBankLine('Titular'),
          cuit: getBankLine('CUIT/CUIL/DNI'),
          entity: getBankLine('Entidad'),
          paymentLink: getBankLine('Link de Pago'),
        },
      },
      scheme: 'text',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  if (trimmed.toUpperCase().startsWith('WIFI:')) {
    const ssidMatch = /S:((?:\\.|[^;])*)/.exec(trimmed);
    const encMatch = /T:([^;]*)/.exec(trimmed);
    const passMatch = /P:((?:\\.|[^;])*)/.exec(trimmed);
    const hiddenMatch = /H:([^;]*)/.exec(trimmed);
    const unescapeWifi = (s: string) => s.replace(/\\([\\;,":])/g, '$1');
    const rawEnc = (encMatch?.[1] ?? 'WPA').toUpperCase();
    const encryption: WifiEncryption = VALID_WIFI_ENC.has(rawEnc as WifiEncryption)
      ? (rawEnc as WifiEncryption)
      : 'WPA';
    return {
      rawText,
      detectedTab: 'wifi',
      parsedFields: {
        wifi: {
          ssid: unescapeWifi(ssidMatch?.[1] ?? ''),
          encryption,
          password: unescapeWifi(passMatch?.[1] ?? ''),
          hidden: (hiddenMatch?.[1] ?? '').toLowerCase() === 'true',
        },
      },
      scheme: 'wifi',
      riskLevel: 'caution',
      riskReason: 'Contiene credenciales de red Wi-Fi. Verifica la red antes de compartir.',
      source,
      timestamp,
    };
  }

  if (trimmed.toUpperCase().startsWith('BEGIN:VCARD')) {
    const getField = (prefix: string): string => {
      const re = new RegExp(`^${prefix}[^:]*:(.*)$`, 'im');
      return re.exec(trimmed)?.[1]?.trim() ?? '';
    };
    const nParts = getField('N').split(';');
    const fn = getField('FN');
    const lastName = nParts[0] ?? '';
    const firstName = nParts[1] ?? fn;
    return {
      rawText,
      detectedTab: 'vcard',
      parsedFields: {
        vcard: {
          firstName,
          lastName,
          company: getField('ORG'),
          title: getField('TITLE'),
          phone: getField('TEL'),
          email: getField('EMAIL'),
          address: getField('ADR').replace(/;+/g, ', ').replace(/^,\s*|,\s*$/g, ''),
          website: getField('URL'),
        },
      },
      scheme: 'vcard',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  if (trimmed.toUpperCase().startsWith('BEGIN:VEVENT')) {
    const getField = (prefix: string): string => {
      const re = new RegExp(`^${prefix}[^:]*:(.*)$`, 'im');
      return re.exec(trimmed)?.[1]?.trim() ?? '';
    };
    return {
      rawText,
      detectedTab: 'calendar',
      parsedFields: {
        calendar: {
          summary: getField('SUMMARY'),
          location: getField('LOCATION'),
          startDateTime: '',
          endDateTime: '',
          description: getField('DESCRIPTION'),
        },
      },
      scheme: 'vevent',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  const waMatch = /^https?:\/\/wa\.me\/(\d+)(?:\?text=(.*))?$/i.exec(trimmed);
  if (waMatch) {
    let decodedMsg = '';
    if (waMatch[2]) {
      try {
        decodedMsg = decodeURIComponent(waMatch[2]);
      } catch {
        decodedMsg = waMatch[2];
      }
    }
    return {
      rawText,
      detectedTab: 'whatsapp',
      parsedFields: {
        whatsapp: {
          countryCode: '+54',
          phone: waMatch[1] ?? '',
          message: decodedMsg,
        },
      },
      scheme: 'https',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  const geoMatch = /^geo:(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/i.exec(trimmed);
  if (geoMatch) {
    return {
      rawText,
      detectedTab: 'geo',
      parsedFields: {
        geo: {
          latitude: geoMatch[1] ?? '',
          longitude: geoMatch[2] ?? '',
          sourceUrl: '',
        },
      },
      scheme: 'geo',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  if (lower.startsWith('mailto:')) {
    const withoutScheme = trimmed.slice(7);
    const [toPart, queryPart] = withoutScheme.split('?');
    const params = new URLSearchParams(queryPart ?? '');
    return {
      rawText,
      detectedTab: 'comms',
      parsedFields: {
        comms: {
          channel: 'email',
          emailTo: toPart ?? '',
          emailSubject: params.get('subject') ?? '',
          emailBody: params.get('body') ?? '',
          smsPhone: '',
          smsBody: '',
          telPhone: '',
        },
      },
      scheme: 'mailto',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  if (lower.startsWith('smsto:')) {
    const rest = trimmed.slice(6);
    const colonIdx = rest.indexOf(':');
    const smsPhone = colonIdx >= 0 ? rest.slice(0, colonIdx) : rest;
    const smsBody = colonIdx >= 0 ? rest.slice(colonIdx + 1) : '';
    return {
      rawText,
      detectedTab: 'comms',
      parsedFields: {
        comms: {
          channel: 'sms',
          emailTo: '',
          emailSubject: '',
          emailBody: '',
          smsPhone,
          smsBody,
          telPhone: '',
        },
      },
      scheme: 'smsto',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  if (lower.startsWith('tel:')) {
    return {
      rawText,
      detectedTab: 'comms',
      parsedFields: {
        comms: {
          channel: 'tel',
          emailTo: '',
          emailSubject: '',
          emailBody: '',
          smsPhone: '',
          smsBody: '',
          telPhone: trimmed.slice(4),
        },
      },
      scheme: 'tel',
      riskLevel: 'safe',
      riskReason: null,
      source,
      timestamp,
    };
  }

  if (lower.startsWith('https://') || lower.startsWith('http://')) {
    return {
      rawText,
      detectedTab: 'url',
      parsedFields: { url: { text: trimmed } },
      scheme: lower.startsWith('https://') ? 'https' : 'http',
      riskLevel: lower.startsWith('http://') ? 'caution' : 'safe',
      riskReason: lower.startsWith('http://')
        ? 'Enlace HTTP sin cifrado TLS. Verifica el dominio antes de abrir.'
        : null,
      source,
      timestamp,
    };
  }

  return {
    rawText,
    detectedTab: 'url',
    parsedFields: { url: { text: rawText } },
    scheme: 'text',
    riskLevel: 'safe',
    riskReason: null,
    source,
    timestamp,
  };
}

export function normalizeLegacyOrV3State(input: unknown): QRProjectState | null {
  if (!isRecord(input) || hasUnsafeKeys(input)) {
    return null;
  }

  const base = createDefaultProjectState();

  const rawTab = input.activeTab;
  if (typeof rawTab === 'string' && VALID_TABS.has(rawTab as PayloadTabId)) {
    base.activeTab = rawTab as PayloadTabId;
  }

  if (isRecord(input.tabData)) {
    const td = input.tabData;
    // Support both v2 (url: string) and v3 (url: { text: string })
    if (typeof td.url === 'string') {
      base.tabData.url.text = asString(td.url, base.tabData.url.text);
    } else if (isRecord(td.url)) {
      base.tabData.url.text = asString(td.url.text, base.tabData.url.text);
    }

    if (isRecord(td.wifi)) {
      const rawEnc = td.wifi.encryption ?? td.wifi.enc;
      base.tabData.wifi = {
        ssid: asString(td.wifi.ssid, '', 64),
        encryption:
          typeof rawEnc === 'string' && VALID_WIFI_ENC.has(rawEnc as WifiEncryption)
            ? (rawEnc as WifiEncryption)
            : 'WPA',
        password: asString(td.wifi.password ?? td.wifi.pass, '', 128),
        hidden: asBoolean(td.wifi.hidden, false),
      };
    }

    if (isRecord(td.whatsapp)) {
      base.tabData.whatsapp = {
        countryCode: asString(td.whatsapp.countryCode ?? td.whatsapp.prefix, '+54', 8),
        phone: asString(td.whatsapp.phone, '', 24),
        message: asString(td.whatsapp.message, '', 500),
      };
    }

    if (isRecord(td.vcard)) {
      base.tabData.vcard = {
        firstName: asString(td.vcard.firstName, '', 100),
        lastName: asString(td.vcard.lastName, '', 100),
        company: asString(td.vcard.company, '', 120),
        title: asString(td.vcard.title, '', 120),
        phone: asString(td.vcard.phone ?? td.vcard.cell, '', 40),
        email: asString(td.vcard.email, '', 150),
        address: asString(td.vcard.address, '', 200),
        website: asString(td.vcard.website, '', 300),
      };
    }

    if (isRecord(td.bank)) {
      base.tabData.bank = {
        cbu: asString(td.bank.cbu, '', 22).replace(/\D/g, ''),
        alias: asString(td.bank.alias, '', 40),
        titular: asString(td.bank.titular, '', 120),
        cuit: asString(td.bank.cuit, '', 24),
        entity: asString(td.bank.entity ?? td.bank.bank, '', 100),
        paymentLink: asString(td.bank.paymentLink, '', 400),
      };
    }

    if (isRecord(td.calendar)) {
      base.tabData.calendar = {
        summary: asString(td.calendar.summary, '', 160),
        location: asString(td.calendar.location, '', 160),
        startDateTime: asString(td.calendar.startDateTime, '', 40),
        endDateTime: asString(td.calendar.endDateTime, '', 40),
        description: asString(td.calendar.description, '', 500),
      };
    }

    if (isRecord(td.geo)) {
      base.tabData.geo = {
        latitude: asString(td.geo.latitude, '', 32),
        longitude: asString(td.geo.longitude, '', 32),
        sourceUrl: asString(td.geo.sourceUrl, '', 500),
      };
    }

    if (isRecord(td.comms)) {
      const ch = td.comms.channel;
      base.tabData.comms = {
        channel: ch === 'sms' || ch === 'tel' ? ch : 'email',
        emailTo: asString(td.comms.emailTo, '', 160),
        emailSubject: asString(td.comms.emailSubject, '', 200),
        emailBody: asString(td.comms.emailBody, '', 500),
        smsPhone: asString(td.comms.smsPhone, '', 32),
        smsBody: asString(td.comms.smsBody, '', 320),
        telPhone: asString(td.comms.telPhone, '', 32),
      };
    }
  }

  if (isRecord(input.style)) {
    const s = input.style;
    const dotColor = sanitizeHexColor(s.dotColor, base.style.dotColor);
    base.style = {
      dotShape:
        typeof s.dotShape === 'string' && VALID_DOT_SHAPES.has(s.dotShape as DotShape)
          ? (s.dotShape as DotShape)
          : base.style.dotShape,
      colorMode:
        typeof s.colorMode === 'string' && VALID_COLOR_MODES.has(s.colorMode as ColorMode)
          ? (s.colorMode as ColorMode)
          : base.style.colorMode,
      dotColor,
      gradColor1: sanitizeHexColor(s.gradColor1, base.style.gradColor1),
      gradColor2: sanitizeHexColor(s.gradColor2, base.style.gradColor2),
      gradAngle: Math.round(asClampedNumber(s.gradAngle, 0, 360, base.style.gradAngle)),
      cornerSquareShape:
        typeof (s.cornerSquareShape ?? s.cornerSquare) === 'string' &&
        VALID_CORNER_SQUARES.has((s.cornerSquareShape ?? s.cornerSquare) as CornerSquareShape)
          ? ((s.cornerSquareShape ?? s.cornerSquare) as CornerSquareShape)
          : base.style.cornerSquareShape,
      cornerSquareColor: sanitizeHexColor(s.cornerSquareColor, dotColor),
      cornerDotShape:
        typeof (s.cornerDotShape ?? s.cornerDot) === 'string' &&
        VALID_CORNER_DOTS.has((s.cornerDotShape ?? s.cornerDot) as CornerDotShape)
          ? ((s.cornerDotShape ?? s.cornerDot) as CornerDotShape)
          : base.style.cornerDotShape,
      cornerDotColor: sanitizeHexColor(s.cornerDotColor, dotColor),
      bgColor: sanitizeHexColor(s.bgColor, base.style.bgColor),
      transparentBg: asBoolean(s.transparentBg, false),
      quietZone: asBoolean(s.quietZone, true),
      errorLevel:
        typeof s.errorLevel === 'string' && VALID_ECC.has(s.errorLevel as ErrorCorrectionLevel)
          ? (s.errorLevel as ErrorCorrectionLevel)
          : base.style.errorLevel,
    };
  }

  if (isRecord(input.frame)) {
    const f = input.frame;
    base.frame = {
      template:
        typeof f.template === 'string' && VALID_FRAMES.has(f.template as CtaFrameTemplate)
          ? (f.template as CtaFrameTemplate)
          : 'none',
      label: asString(f.label, '', 32),
      frameColor: sanitizeHexColor(f.frameColor, base.frame.frameColor),
      textColor: sanitizeHexColor(f.textColor, base.frame.textColor),
      borderRadius: Math.round(asClampedNumber(f.borderRadius, 0, 32, base.frame.borderRadius)),
    };
  }

  if (isRecord(input.logo)) {
    const l = input.logo;
    const active = asBoolean(l.active, false);
    const rawDataUrl = asString(l.dataUrl, '', 7_000_000);
    const safeDataUrl =
      rawDataUrl.startsWith('data:image/png;') ||
      rawDataUrl.startsWith('data:image/jpeg;') ||
      rawDataUrl.startsWith('data:image/webp;') ||
      rawDataUrl.startsWith('data:image/svg+xml;')
        ? rawDataUrl
        : '';

    base.logo = {
      active: active && (Boolean(safeDataUrl) || typeof l.logoBlobId === 'string' || typeof l.galleryIconId === 'string'),
      source: l.source === 'gallery' || l.source === 'upload' ? l.source : safeDataUrl ? 'upload' : 'none',
      logoBlobId: typeof l.logoBlobId === 'string' ? l.logoBlobId.slice(0, 80) : null,
      dataUrl: safeDataUrl,
      fileName: asString(l.fileName, '', 120),
      galleryIconId: typeof l.galleryIconId === 'string' ? (l.galleryIconId as QRProjectState['logo']['galleryIconId']) : null,
      galleryIconColor: sanitizeHexColor(l.galleryIconColor, base.logo.galleryIconColor),
      cropShape:
        typeof l.cropShape === 'string' && VALID_CROP_SHAPES.has(l.cropShape as LogoCropShape)
          ? (l.cropShape as LogoCropShape)
          : 'rounded',
      size: asClampedNumber(l.size, 0.15, 0.4, base.logo.size),
      haloMargin: Math.round(asClampedNumber(l.haloMargin ?? l.margin, 0, 16, base.logo.haloMargin)),
    };
    if (base.logo.active) {
      base.style.errorLevel = 'H';
    }
  }

  if (typeof input.compiledPayload === 'string' && input.compiledPayload.length > 0) {
    base.compiledPayload = input.compiledPayload.slice(0, 4000);
  }

  return base;
}

export function isValidExportedConfigV3(input: unknown): input is ExportedConfigV3 {
  if (!isRecord(input) || hasUnsafeKeys(input)) return false;
  if (input.app !== 'Generador-QR-Suite-Pro' || input.schemaVersion !== 3) return false;
  if (typeof input.exportedAt !== 'string') return false;
  if (!normalizeLegacyOrV3State(input.state)) return false;
  if (input.customPresets !== undefined && !Array.isArray(input.customPresets)) return false;
  return true;
}

export function sanitizeDesignPresets(input: unknown): DesignPreset[] {
  if (!Array.isArray(input)) return [];
  const valid: DesignPreset[] = [];
  for (const item of input) {
    if (!isRecord(item) || hasUnsafeKeys(item)) continue;
    if (typeof item.id !== 'string' || typeof item.name !== 'string') continue;
    if (!isRecord(item.style) || !isRecord(item.frame)) continue;
    const previewColors = Array.isArray(item.previewColors) && item.previewColors.length === 3
      ? ([
          sanitizeHexColor(item.previewColors[0], '#0f172a'),
          sanitizeHexColor(item.previewColors[1], '#4f46e5'),
          sanitizeHexColor(item.previewColors[2], '#ffffff'),
        ] as [string, string, string])
      : (['#0f172a', '#4f46e5', '#ffffff'] as [string, string, string]);
    valid.push({
      id: item.id.slice(0, 64),
      name: item.name.slice(0, 40),
      isBuiltIn: false,
      style: item.style as DesignPreset['style'],
      frame: {
        template:
          typeof item.frame.template === 'string' && VALID_FRAMES.has(item.frame.template as CtaFrameTemplate)
            ? (item.frame.template as CtaFrameTemplate)
            : 'none',
        label: asString(item.frame.label, '', 32),
        frameColor: sanitizeHexColor(item.frame.frameColor, '#0f172a'),
        textColor: sanitizeHexColor(item.frame.textColor, '#ffffff'),
        borderRadius: Math.round(asClampedNumber(item.frame.borderRadius, 0, 32, 16)),
      },
      previewColors,
    });
  }
  return valid;
}
