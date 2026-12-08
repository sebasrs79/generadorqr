export type PayloadTabId =
  | 'url'
  | 'wifi'
  | 'whatsapp'
  | 'vcard'
  | 'bank'
  | 'calendar'
  | 'geo'
  | 'comms';

export type WifiEncryption = 'WPA' | 'WPA2' | 'SAE' | 'WEP' | 'nopass';
export type CommsChannel = 'email' | 'sms' | 'tel';
export type AppTheme = 'dark' | 'light';
export type AppView = 'editor' | 'scanner' | 'batch';

export interface UrlPayloadData {
  text: string;
}

export interface WifiPayloadData {
  ssid: string;
  encryption: WifiEncryption;
  password: string;
  hidden: boolean;
}

export interface WhatsAppPayloadData {
  countryCode: string;
  phone: string;
  message: string;
}

export interface VCardPayloadData {
  firstName: string;
  lastName: string;
  company: string;
  title: string;
  phone: string;
  email: string;
  address: string;
  website: string;
}

export interface BankPayloadData {
  cbu: string;
  alias: string;
  titular: string;
  cuit: string;
  entity: string;
  paymentLink: string;
}

export interface CalendarPayloadData {
  summary: string;
  location: string;
  startDateTime: string;
  endDateTime: string;
  description: string;
}

export interface GeoPayloadData {
  latitude: string;
  longitude: string;
  sourceUrl: string;
}

export interface CommsPayloadData {
  channel: CommsChannel;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  smsPhone: string;
  smsBody: string;
  telPhone: string;
}

export interface PayloadDataMap {
  url: UrlPayloadData;
  wifi: WifiPayloadData;
  whatsapp: WhatsAppPayloadData;
  vcard: VCardPayloadData;
  bank: BankPayloadData;
  calendar: CalendarPayloadData;
  geo: GeoPayloadData;
  comms: CommsPayloadData;
}

export type DotShape =
  | 'rounded'
  | 'dots'
  | 'classy'
  | 'classy-rounded'
  | 'square'
  | 'extra-rounded';

export type CornerSquareShape = 'extra-rounded' | 'dot' | 'square';
export type CornerDotShape = 'dot' | 'square';
export type ColorMode = 'solid' | 'linear' | 'radial';
export type ErrorCorrectionLevel = 'L' | 'M' | 'Q' | 'H';
export type LogoCropShape = 'square' | 'rounded' | 'circle';

export type CtaFrameTemplate =
  | 'none'
  | 'scan-me'
  | 'free-wifi'
  | 'view-menu'
  | 'pay-here'
  | 'schedule';

export type EmbeddedIconId =
  | 'wifi'
  | 'whatsapp'
  | 'bank'
  | 'location'
  | 'calendar'
  | 'instagram'
  | 'youtube'
  | 'linkedin'
  | 'web'
  | 'phone';

export interface QRStyleConfig {
  dotShape: DotShape;
  colorMode: ColorMode;
  dotColor: string;
  gradColor1: string;
  gradColor2: string;
  gradAngle: number;
  cornerSquareShape: CornerSquareShape;
  cornerSquareColor: string;
  cornerDotShape: CornerDotShape;
  cornerDotColor: string;
  bgColor: string;
  transparentBg: boolean;
  quietZone: boolean;
  errorLevel: ErrorCorrectionLevel;
}

export interface QRFrameConfig {
  template: CtaFrameTemplate;
  label: string;
  frameColor: string;
  textColor: string;
  borderRadius: number;
}

export interface QRLogoConfig {
  active: boolean;
  source: 'none' | 'upload' | 'gallery';
  logoBlobId: string | null;
  dataUrl: string;
  fileName: string;
  galleryIconId: EmbeddedIconId | null;
  galleryIconColor: string;
  cropShape: LogoCropShape;
  size: number;
  haloMargin: number;
}

export interface QRProjectState {
  schemaVersion: 3;
  activeTab: PayloadTabId;
  tabData: PayloadDataMap;
  compiledPayload: string;
  style: QRStyleConfig;
  frame: QRFrameConfig;
  logo: QRLogoConfig;
}

export interface ScanDistancesCm {
  d30cm: number;
  d100cm: number;
  d300cm: number;
}

export interface QRDiagnosticReport {
  payloadBytes: number;
  maxCapacityBytes: number;
  saturationPercent: number;
  estimatedVersion: number;
  modulesPerSide: number;
  quietZoneModules: number;
  quietZonePxAt400: number;
  effectiveEcc: ErrorCorrectionLevel;
  isPayloadOversized: boolean;
  minContrastRatio: number;
  isContrastCompliant: boolean;
  isInvertedPolarity: boolean;
  scanDistancesCm: ScanDistancesCm;
  verification: {
    status: 'idle' | 'verifying' | 'verified' | 'failed';
    decodedText: string | null;
    durationMs: number | null;
  };
  stressTest: {
    status: 'idle' | 'running' | 'passed' | 'failed';
    message: string | null;
  };
}

export interface HistoryRecord {
  id: string;
  createdAt: number;
  title: string;
  type: PayloadTabId;
  thumbnailBlob: Blob | null;
  state: QRProjectState;
}

export interface DesignPreset {
  id: string;
  name: string;
  isBuiltIn: boolean;
  style: Partial<QRStyleConfig>;
  frame: QRFrameConfig;
  previewColors: [string, string, string];
}

export type ExportRasterFormat = 'png' | 'webp' | 'jpeg';
export type ExportFormat = ExportRasterFormat | 'svg';
export type ExportResolution = 512 | 1024 | 2048 | 4096;

export interface UIPreferences {
  theme: AppTheme;
  lastExportFormat: ExportFormat;
  lastExportRes: ExportResolution;
}

export interface ExportedConfigV3 {
  app: 'Generador-QR-Suite-Pro';
  schemaVersion: 3;
  exportedAt: string;
  state: QRProjectState;
  customPresets?: DesignPreset[];
}

export interface ScanInspectionResult {
  rawText: string;
  detectedTab: PayloadTabId;
  parsedFields: Partial<PayloadDataMap>;
  scheme: string | null;
  riskLevel: 'safe' | 'caution' | 'danger';
  riskReason: string | null;
  source: 'file' | 'clipboard' | 'camera';
  timestamp: number;
}

export interface BatchJobItem {
  index: number;
  rawPayload: string;
  rawFilename: string;
  sanitizedFilename: string;
  formulaFlagged: boolean;
  status: 'pending' | 'done' | 'error';
  error?: string;
}

export type ToastSeverity = 'info' | 'success' | 'warning' | 'error';

export interface ToastMessage {
  id: number;
  text: string;
  severity: ToastSeverity;
}

export interface PayloadValidationIssue {
  field: string;
  message: string;
  severity: 'error' | 'warning';
}

export interface PayloadCompilationResult {
  payload: string;
  issues: PayloadValidationIssue[];
  isValid: boolean;
  summaryTitle: string;
}

export function assertNever(value: never): never {
  throw new Error(`Unexpected discriminated union member: ${String(value)}`);
}

export function createDefaultProjectState(): QRProjectState {
  return {
    schemaVersion: 3,
    activeTab: 'url',
    tabData: {
      url: { text: 'https://github.com' },
      wifi: { ssid: '', encryption: 'WPA', password: '', hidden: false },
      whatsapp: { countryCode: '+54', phone: '', message: '' },
      vcard: {
        firstName: '',
        lastName: '',
        company: '',
        title: '',
        phone: '',
        email: '',
        address: '',
        website: '',
      },
      bank: {
        cbu: '',
        alias: '',
        titular: '',
        cuit: '',
        entity: '',
        paymentLink: '',
      },
      calendar: {
        summary: '',
        location: '',
        startDateTime: '',
        endDateTime: '',
        description: '',
      },
      geo: {
        latitude: '',
        longitude: '',
        sourceUrl: '',
      },
      comms: {
        channel: 'email',
        emailTo: '',
        emailSubject: '',
        emailBody: '',
        smsPhone: '',
        smsBody: '',
        telPhone: '',
      },
    },
    compiledPayload: 'https://github.com',
    style: {
      dotShape: 'rounded',
      colorMode: 'solid',
      dotColor: '#0f172a',
      gradColor1: '#4f46e5',
      gradColor2: '#06b6d4',
      gradAngle: 45,
      cornerSquareShape: 'extra-rounded',
      cornerSquareColor: '#0f172a',
      cornerDotShape: 'dot',
      cornerDotColor: '#0f172a',
      bgColor: '#ffffff',
      transparentBg: false,
      quietZone: true,
      errorLevel: 'H',
    },
    frame: {
      template: 'none',
      label: '',
      frameColor: '#0f172a',
      textColor: '#ffffff',
      borderRadius: 16,
    },
    logo: {
      active: false,
      source: 'none',
      logoBlobId: null,
      dataUrl: '',
      fileName: '',
      galleryIconId: null,
      galleryIconColor: '#0f172a',
      cropShape: 'rounded',
      size: 0.3,
      haloMargin: 6,
    },
  };
}
