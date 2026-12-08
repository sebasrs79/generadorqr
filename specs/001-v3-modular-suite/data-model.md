# Data Model: Generador de Códigos QR Pro (v3 Modular Suite)

**Feature**: `001-v3-modular-suite` | **Date**: 2026-12-08

Todas las estructuras utilizan TypeScript `strict: true`, uniones discriminadas exhaustivas (`never` check) y *type guards* en tiempo de ejecución.

## 1. Tipos de Contenido (Discriminated Union — 8 Payloads)

```ts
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
```

### Estructura `PayloadDataMap` (cada pestaña conserva sus datos al alternar)

| Entidad / Clave | Campos y Restricciones de Validación |
|---|---|
| `url` | `text: string` (default `'https://github.com'`, máx. recomendado 1.200 bytes; advertencia de saturación > 500 bytes) |
| `wifi` | `ssid: string` (requerido, máx. 32 bytes UTF-8), `encryption: WifiEncryption` (default `'WPA'`), `password: string` (requerido ≥ 8 chars si `WPA`/`WPA2`/`SAE`, ≥ 5 chars si `WEP`, omitido si `nopass`), `hidden: boolean` (default `false`) |
| `whatsapp` | `countryCode: string` (E.164 prefijo, default `'+54'`), `phone: string` (solo dígitos, 6–15 dígitos), `message: string` (opcional, máx. 500 chars) |
| `vcard` | `firstName: string` (requerido), `lastName: string`, `company: string`, `title: string`, `phone: string`, `email: string` (formato RFC básico opcional), `address: string`, `website: string` (URL opcional) |
| `bank` | `cbu: string` (exactamente 22 dígitos numéricos cuando se completa; validación oficial Bloque 1 `[7,1,3,9,7,1,3]` pos `0..6` -> dígito `7` y Bloque 2 `[3,9,7,1,3,9,7,1,3,9,7,1,3]` pos `8..20` -> dígito `21`), `alias: string` (6–20 chars alfanuméricos/puntos/guiones), `titular: string`, `cuit: string`, `entity: string`, `paymentLink: string` (URL opcional `https://`) |
| `calendar` | `summary: string` (requerido), `location: string`, `startDateTime: string` (ISO local `YYYY-MM-DDTHH:mm`), `endDateTime: string` (debe ser `>= startDateTime`), `description: string` (opcional) |
| `geo` | `latitude: string` (rango numérico `[-90, 90]`), `longitude: string` (rango numérico `[-180, 180]`), `sourceUrl: string` (entrada opcional de Google Maps para extracción automática `@lat,lng` o `?q=lat,lng`) |
| `comms` | `channel: CommsChannel` (`'email' \| 'sms' \| 'tel'`), `emailTo: string`, `emailSubject: string`, `emailBody: string`, `smsPhone: string`, `smsBody: string`, `telPhone: string` |

## 2. Configuración Visual, Marco CTA y Logo (`QRProjectState`)

```ts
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
```

### Entidad `QRStyleConfig`
- `dotShape: DotShape` (default `'rounded'`)
- `colorMode: ColorMode` (default `'solid'`)
- `dotColor: string` (HEX `#RRGGBB`, default `'#0f172a'`)
- `gradColor1: string` (HEX `#RRGGBB`, default `'#4f46e5'`)
- `gradColor2: string` (HEX `#RRGGBB`, default `'#06b6d4'`)
- `gradAngle: number` (entero `0..360`, step `5`, default `45`)
- `cornerSquareShape: CornerSquareShape` (default `'extra-rounded'`)
- `cornerSquareColor: string` (HEX `#RRGGBB`, independiente, default `'#0f172a'`)
- `cornerDotShape: CornerDotShape` (default `'dot'`)
- `cornerDotColor: string` (HEX `#RRGGBB`, independiente, default `'#0f172a'`)
- `bgColor: string` (HEX `#RRGGBB`, default `'#ffffff'`)
- `transparentBg: boolean` (default `false`)
- `quietZone: boolean` (default `true`; cuando es `true`, ≥ 4 módulos dinámicos ISO/IEC 18004)
- `errorLevel: ErrorCorrectionLevel` (default `'H'`; forzado a `'H'` y bloqueado cuando `logo.active === true`)

### Entidad `QRFrameConfig`
- `template: CtaFrameTemplate` (default `'none'`)
- `label: string` (máx. 32 chars; defaults por plantilla: `""`, `"ESCANÉAME"`, `"WI-FI GRATIS"`, `"VER MENÚ"`, `"PAGAR AQUÍ"`, `"AGENDAR"`)
- `frameColor: string` (HEX `#RRGGBB`, default `'#0f172a'`)
- `textColor: string` (HEX `#RRGGBB`, default `'#ffffff'`)
- `borderRadius: number` (rango `0..32` px, default `16`)

### Entidad `QRLogoConfig`
- `active: boolean` (default `false`)
- `source: 'none' | 'upload' | 'gallery'`
- `logoBlobId: string | null` (clave en IndexedDB `logo_blobs_v3` para archivos subidos)
- `dataUrl: string` (cache en memoria/exportación o data URL del SVG de galería renderizado)
- `fileName: string` (máx. 120 chars)
- `galleryIconId: EmbeddedIconId | null`
- `galleryIconColor: string` (HEX `#RRGGBB`, default `'#0f172a'`)
- `cropShape: LogoCropShape` (default `'rounded'`)
- `size: number` (rango `0.15..0.40`, step `0.05`, default `0.30`)
- `haloMargin: number` (rango `0..16` px, default `6`)

### Entidad Raíz `QRProjectState`
- `schemaVersion: 3`
- `activeTab: PayloadTabId`
- `tabData: PayloadDataMap`
- `compiledPayload: string`
- `style: QRStyleConfig`
- `frame: QRFrameConfig`
- `logo: QRLogoConfig`

## 3. Diagnóstico Óptico, Verificación y Escáner

### Entidad `QRDiagnosticReport`
- `payloadBytes: number`
- `estimatedVersion: number` (`1..40`)
- `modulesPerSide: number` (`17 + 4 * estimatedVersion`)
- `quietZoneModules: number` (`4` si `quietZone === true`, `0` si `false`)
- `effectiveEcc: ErrorCorrectionLevel`
- `isPayloadOversized: boolean`
- `minContrastRatio: number` (WCAG `1.0..21.0`)
- `isContrastCompliant: boolean` (`minContrastRatio >= 4.5`)
- `isInvertedPolarity: boolean` (`!transparentBg && luminance(bg) <= maxForegroundLuminance`)
- `scanDistancesCm: { d30cm: number; d100cm: number; d300cm: number }`
- `verification: { status: 'idle' | 'verifying' | 'verified' | 'failed'; decodedText: string | null; durationMs: number | null }`
- `stressTest: { status: 'idle' | 'running' | 'passed' | 'failed'; message: string | null }`

### Entidad `ScanInspectionResult`
- `rawText: string` (siempre tratado como texto plano sin HTML)
- `detectedTab: PayloadTabId`
- `parsedFields: Partial<PayloadDataMap>` (datos extraídos listos para "Importar al Editor")
- `scheme: string | null` (`'https' | 'http' | 'javascript' | 'data' | 'vbscript' | 'wifi' | 'vcard' | 'geo' | 'mailto' | 'tel' | 'smsto' | 'text'`)
- `riskLevel: 'safe' | 'caution' | 'danger'`
- `riskReason: string | null`
- `source: 'file' | 'clipboard' | 'camera'`
- `timestamp: number`

## 4. Persistencia IndexedDB (`qr-suite-v3-db`), Presets y Batch

### Entidad `HistoryRecord` (clave `history_records_v3`)
- `id: string` (`hist_${timestamp}_${random}`)
- `createdAt: number`
- `title: string` (máx. 80 chars)
- `type: PayloadTabId`
- `thumbnailBlob: Blob | null` (PNG/WebP `128×128`)
- `state: QRProjectState` (instantánea completa; si `logo.logoBlobId` existe, el binario vive en `logo_blobs_v3`)

### Entidad `DesignPreset` (10 predefinidos + `custom_presets_v3`)
- `id: string`
- `name: string` (requerido, 2–40 chars)
- `isBuiltIn: boolean`
- `style: Omit<QRStyleConfig, 'quietZone' | 'errorLevel'> & Partial<Pick<QRStyleConfig, 'quietZone' | 'errorLevel'>>`
- `frame: QRFrameConfig`
- `previewColors: [string, string, string]` (swatch visual en selector)

### Entidad `BatchJobItem` y `BatchConfig`
- `rows: Array<{ index: number; rawPayload: string; rawFilename: string; sanitizedFilename: string; formulaFlagged: boolean; status: 'pending' | 'done' | 'error'; error?: string }>`
- `format: 'png' | 'svg' | 'webp'`
- `resolution: 512 | 1024 | 2048`
- `maxRecommendedRows: 500`

### Reglas de Transición de Estado (Zustand + Undo/Redo)
1. Toda mutación de `QRProjectState` empuja la instantánea anterior a `past` (máx. 40 entradas, FIFO) y limpia `future`, excepto mutaciones de texto rápido dentro de 400 ms que se agrupan sobre la misma entrada.
2. Si `logo.active` pasa a `true`, `style.errorLevel` transiciona inmediatamente a `'H'` y queda bloqueado hasta que `logo.active` pase a `false`.
3. `loadState(incoming)` valida el esquema, resincroniza `activeTab`, `tabData`, `compiledPayload`, `style`, `frame` y `logo` en una única transacción atómica del store, dispara el render debounced y emite `tool:qr-updated`.
