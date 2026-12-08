import type {
  CtaFrameTemplate,
  DesignPreset,
  EmbeddedIconId,
  LogoCropShape,
} from './types';

export const CTA_FRAME_CATALOG: ReadonlyArray<{
  id: CtaFrameTemplate;
  name: string;
  defaultLabel: string;
}> = [
  { id: 'none', name: 'Sin marco', defaultLabel: '' },
  { id: 'scan-me', name: 'ESCANÉAME', defaultLabel: 'ESCANÉAME' },
  { id: 'free-wifi', name: 'WI-FI GRATIS', defaultLabel: 'WI-FI GRATIS' },
  { id: 'view-menu', name: 'VER MENÚ', defaultLabel: 'VER MENÚ' },
  { id: 'pay-here', name: 'PAGAR AQUÍ', defaultLabel: 'PAGAR AQUÍ' },
  { id: 'schedule', name: 'AGENDAR', defaultLabel: 'AGENDAR' },
] as const;

export const BUILT_IN_PRESETS = [
  {
    id: 'industrial-hmi',
    name: 'Industrial HMI',
    isBuiltIn: true,
    style: {
      dotShape: 'rounded',
      colorMode: 'solid',
      dotColor: '#0f172a',
      cornerSquareShape: 'extra-rounded',
      cornerSquareColor: '#0f172a',
      cornerDotShape: 'dot',
      cornerDotColor: '#4f46e5',
      bgColor: '#ffffff',
      transparentBg: false,
    },
    frame: {
      template: 'none',
      label: '',
      frameColor: '#0f172a',
      textColor: '#ffffff',
      borderRadius: 16,
    },
    previewColors: ['#0f172a', '#4f46e5', '#ffffff'],
  },
  {
    id: 'corporativo-indigo',
    name: 'Corporativo Indigo',
    isBuiltIn: true,
    style: {
      dotShape: 'classy-rounded',
      colorMode: 'linear',
      gradColor1: '#1e1b4b',
      gradColor2: '#4338ca',
      gradAngle: 45,
      cornerSquareShape: 'extra-rounded',
      cornerSquareColor: '#1e1b4b',
      cornerDotShape: 'dot',
      cornerDotColor: '#4338ca',
      bgColor: '#ffffff',
      transparentBg: false,
    },
    frame: {
      template: 'scan-me',
      label: 'ESCANÉAME',
      frameColor: '#1e1b4b',
      textColor: '#ffffff',
      borderRadius: 18,
    },
    previewColors: ['#1e1b4b', '#4338ca', '#ffffff'],
  },
  {
    id: 'comercio-pago',
    name: 'Pago / Comercio',
    isBuiltIn: true,
    style: {
      dotShape: 'rounded',
      colorMode: 'solid',
      dotColor: '#064e3b',
      cornerSquareShape: 'extra-rounded',
      cornerSquareColor: '#047857',
      cornerDotShape: 'dot',
      cornerDotColor: '#064e3b',
      bgColor: '#ffffff',
      transparentBg: false,
    },
    frame: {
      template: 'pay-here',
      label: 'PAGAR AQUÍ',
      frameColor: '#065f46',
      textColor: '#ffffff',
      borderRadius: 16,
    },
    previewColors: ['#064e3b', '#047857', '#ffffff'],
  },
  {
    id: 'wifi-invitados',
    name: 'Wi-Fi Invitados',
    isBuiltIn: true,
    style: {
      dotShape: 'dots',
      colorMode: 'linear',
      gradColor1: '#0c4a6e',
      gradColor2: '#0284c7',
      gradAngle: 135,
      cornerSquareShape: 'dot',
      cornerSquareColor: '#0369a1',
      cornerDotShape: 'dot',
      cornerDotColor: '#0c4a6e',
      bgColor: '#ffffff',
      transparentBg: false,
    },
    frame: {
      template: 'free-wifi',
      label: 'WI-FI GRATIS',
      frameColor: '#0369a1',
      textColor: '#ffffff',
      borderRadius: 20,
    },
    previewColors: ['#0c4a6e', '#0284c7', '#ffffff'],
  },
  {
    id: 'menu-bistro',
    name: 'Menú Bistró',
    isBuiltIn: true,
    style: {
      dotShape: 'classy',
      colorMode: 'solid',
      dotColor: '#451a03',
      cornerSquareShape: 'square',
      cornerSquareColor: '#78350f',
      cornerDotShape: 'square',
      cornerDotColor: '#451a03',
      bgColor: '#fffbeb',
      transparentBg: false,
    },
    frame: {
      template: 'view-menu',
      label: 'VER MENÚ',
      frameColor: '#78350f',
      textColor: '#fef3c7',
      borderRadius: 12,
    },
    previewColors: ['#451a03', '#78350f', '#fffbeb'],
  },
  {
    id: 'agenda-evento',
    name: 'Agenda / Evento',
    isBuiltIn: true,
    style: {
      dotShape: 'extra-rounded',
      colorMode: 'linear',
      gradColor1: '#312e81',
      gradColor2: '#0369a1',
      gradAngle: 90,
      cornerSquareShape: 'extra-rounded',
      cornerSquareColor: '#312e81',
      cornerDotShape: 'dot',
      cornerDotColor: '#0369a1',
      bgColor: '#f8fafc',
      transparentBg: false,
    },
    frame: {
      template: 'schedule',
      label: 'AGENDAR',
      frameColor: '#312e81',
      textColor: '#ffffff',
      borderRadius: 18,
    },
    previewColors: ['#312e81', '#0369a1', '#f8fafc'],
  },
  {
    id: 'imprenta-mono',
    name: 'Imprenta Puro',
    isBuiltIn: true,
    style: {
      dotShape: 'square',
      colorMode: 'solid',
      dotColor: '#000000',
      cornerSquareShape: 'square',
      cornerSquareColor: '#000000',
      cornerDotShape: 'square',
      cornerDotColor: '#000000',
      bgColor: '#ffffff',
      transparentBg: false,
    },
    frame: {
      template: 'none',
      label: '',
      frameColor: '#000000',
      textColor: '#ffffff',
      borderRadius: 4,
    },
    previewColors: ['#000000', '#334155', '#ffffff'],
  },
  {
    id: 'oceano-radial',
    name: 'Océano Radial',
    isBuiltIn: true,
    style: {
      dotShape: 'rounded',
      colorMode: 'radial',
      gradColor1: '#0f172a',
      gradColor2: '#0369a1',
      gradAngle: 0,
      cornerSquareShape: 'dot',
      cornerSquareColor: '#0f172a',
      cornerDotShape: 'dot',
      cornerDotColor: '#0369a1',
      bgColor: '#ffffff',
      transparentBg: false,
    },
    frame: {
      template: 'scan-me',
      label: 'ESCANÉAME',
      frameColor: '#0f172a',
      textColor: '#e0f2fe',
      borderRadius: 22,
    },
    previewColors: ['#0f172a', '#0369a1', '#ffffff'],
  },
  {
    id: 'retail-rubi',
    name: 'Retail Alto Contraste',
    isBuiltIn: true,
    style: {
      dotShape: 'rounded',
      colorMode: 'solid',
      dotColor: '#7f1d1d',
      cornerSquareShape: 'extra-rounded',
      cornerSquareColor: '#991b1b',
      cornerDotShape: 'dot',
      cornerDotColor: '#450a0a',
      bgColor: '#ffffff',
      transparentBg: false,
    },
    frame: {
      template: 'scan-me',
      label: 'ESCANÉAME',
      frameColor: '#991b1b',
      textColor: '#ffffff',
      borderRadius: 14,
    },
    previewColors: ['#7f1d1d', '#991b1b', '#ffffff'],
  },
  {
    id: 'eco-botanico',
    name: 'Eco / Botánico',
    isBuiltIn: true,
    style: {
      dotShape: 'classy-rounded',
      colorMode: 'solid',
      dotColor: '#14532d',
      cornerSquareShape: 'dot',
      cornerSquareColor: '#166534',
      cornerDotShape: 'dot',
      cornerDotColor: '#14532d',
      bgColor: '#f0fdf4',
      transparentBg: false,
    },
    frame: {
      template: 'none',
      label: '',
      frameColor: '#166534',
      textColor: '#ffffff',
      borderRadius: 16,
    },
    previewColors: ['#14532d', '#166534', '#f0fdf4'],
  },
] as const satisfies readonly DesignPreset[];

export interface EmbeddedIconEntry {
  id: EmbeddedIconId;
  label: string;
  /** Pure SVG inner vector paths in a 24x24 viewBox (stroke/fill controlled via currentColor) */
  paths: string;
}

export const EMBEDDED_SVG_ICONS = [
  {
    id: 'wifi',
    label: 'Wi-Fi',
    paths:
      '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><circle cx="12" cy="20" r="1.4" fill="currentColor" stroke="none"/>',
  },
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    paths:
      '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><path d="M9.5 9.5c.3 1.8 2.2 3.7 4 4l1.2-1.1 1.6.9-.4 1.7c-2.5.4-6.3-3.4-5.9-5.9l1.7-.4.9 1.6z"/>',
  },
  {
    id: 'bank',
    label: 'Banco',
    paths:
      '<line x1="3" y1="21" x2="21" y2="21"/><line x1="6" y1="18" x2="6" y2="11"/><line x1="10" y1="18" x2="10" y2="11"/><line x1="14" y1="18" x2="14" y2="11"/><line x1="18" y1="18" x2="18" y2="11"/><polygon points="12 3 2 8 22 8 12 3"/>',
  },
  {
    id: 'location',
    label: 'Ubicación',
    paths:
      '<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  },
  {
    id: 'calendar',
    label: 'Calendario',
    paths:
      '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M9 15l2 2 4-4"/>',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    paths:
      '<rect x="2" y="2" width="20" height="20" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    paths:
      '<rect x="2" y="5" width="20" height="14" rx="4"/><polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none"/>',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    paths:
      '<rect x="2" y="2" width="20" height="20" rx="4"/><line x1="8" y1="11" x2="8" y2="17"/><circle cx="8" cy="7.5" r="1.1" fill="currentColor" stroke="none"/><path d="M12 17v-6m0 2.5a2.5 2.5 0 0 1 5 0V17"/>',
  },
  {
    id: 'web',
    label: 'Web',
    paths:
      '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  },
  {
    id: 'phone',
    label: 'Teléfono',
    paths:
      '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z"/>',
  },
] as const satisfies readonly EmbeddedIconEntry[];

export function getEmbeddedIconById(id: EmbeddedIconId): EmbeddedIconEntry | undefined {
  return EMBEDDED_SVG_ICONS.find((icon) => icon.id === id);
}

/**
 * Generates a 100% self-contained inline SVG Data URL (zero external links)
 * for any of the 10 embedded gallery icons with custom tint color and crop shape.
 */
export function buildEmbeddedIconDataUrl(
  iconId: EmbeddedIconId,
  colorHex: string,
  cropShape: LogoCropShape,
): string {
  const entry = getEmbeddedIconById(iconId);
  if (!entry) return '';

  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(colorHex) ? colorHex : '#0f172a';
  const radius = cropShape === 'circle' ? 32 : cropShape === 'rounded' ? 14 : 2;

  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 64 64">',
    `<rect x="1" y="1" width="62" height="62" rx="${radius}" fill="#ffffff" stroke="${safeColor}" stroke-width="2.5"/>`,
    `<g transform="translate(14 14) scale(1.5)" fill="none" stroke="${safeColor}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" color="${safeColor}">`,
    entry.paths,
    '</g>',
    '</svg>',
  ].join('');

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
