# Contract: Exportación Multiformato, PDF Vectorial, JSON & IndexedDB

**Modules**: `src/services/exporter.ts`, `src/services/storage.ts`, `src/services/sanitizer.ts` | **Feature**: `001-v3-modular-suite`

## 1. Exportación Raster y Vectorial (`src/services/exporter.ts`)

| Función | Parámetros | Retorno | Garantías |
|---|---|---|---|
| `exportComposedSvg(state)` | `QRProjectState` | `Promise<string>` | SVG vectorial puro con Quiet Zone real (≥ 4 módulos), Marco CTA integrado, logo/icono embebido como data URI local; **0 URLs externas** (`http://` / `https://` en `href`/`src`). |
| `exportRasterBlob(state, format, resolution)` | `format: 'png' \| 'webp' \| 'jpeg'`, `resolution: 512 \| 1024 \| 2048 \| 4096` | `Promise<{ blob: Blob; fallbackBgApplied: boolean }>` | Mantiene canal alfa en `png`/`webp`; en `jpeg` con `transparentBg: true` aplica `#FFFFFF` y retorna `fallbackBgApplied: true`. |
| `exportPdfIndividual(state, options)` | `{ sizeMm: number (20..200); marginMm: number (2..20) }` | `Promise<Blob>` | PDF vectorial real vía `jsPDF({ unit: 'mm' })` + `svg2pdf.js`. |
| `exportPdfPoster(state, options)` | `{ paper: 'a5' \| 'a4'; title: string; subtitleLines: string[] }` | `Promise<Blob>` | Cartel imprimible vectorial con título, QR vectorial centrado y resumen legible debajo (ideal Wi-Fi o Alias/CBU). |
| `exportPdfStickers(state, options)` | `{ cols: number (2..6); rows: number (2..8); marginMm: number; showCutGuides: boolean }` | `Promise<Blob>` | Planilla A4 (`210×297 mm`) vectorial con grilla uniforme y líneas guía de corte punteadas. |
| `shareQrImage(blob, title)` | `Blob`, `string` | `Promise<'shared' \| 'unsupported' \| 'cancelled'>` | Usa `navigator.share({ files })` cuando `navigator.canShare` es compatible, con fallback limpio. |

## 2. Persistencia IndexedDB (`src/services/storage.ts`)

Base de datos: `qr-suite-v3-db`, object store `kv` vía `idb-keyval` (`createStore`).

| Clave | Tipo | Comportamiento |
|---|---|---|
| `history_records_v3` | `HistoryRecord[]` | Ordenado descendente por `createdAt`; sin límite artificial de 5 MB (cap operativo configurable ej. 100 registros recientes). |
| `logo_blobs_v3` | `Record<string, Blob>` | Almacena archivos de logo subidos por `logoBlobId`; limpieza automática de blobs huérfanos al borrar historial. |
| `custom_presets_v3` | `DesignPreset[]` | Presets personalizados creados por el usuario. |
| `ui_preferences_v3` | `{ theme: 'dark' \| 'light'; lastExportFormat: string; lastExportRes: number }` | Preferencias HMI persistentes (default `theme: 'dark'`). |

## 3. Esquema de Exportación/Importación JSON (`.json`)

```ts
export interface ExportedConfigV3 {
  app: 'Generador-QR-Suite-Pro';
  schemaVersion: 3;
  exportedAt: string; // ISO-8601
  state: QRProjectState;
  customPresets?: DesignPreset[];
}
```
- Validado por `isValidExportedConfigV3(input: unknown)` antes de aplicar. Rechaza archivos > 10 MB, JSON malformado o claves inseguras (`__proto__`, `constructor`, `prototype`).

## 4. Contrato de Sanitización (`src/services/sanitizer.ts`)

- `sanitizeSvgMarkup(rawSvg: string): { ok: true; svg: string } | { ok: false; reason: string }`: parsea vía `DOMParser('image/svg+xml')`, elimina elementos peligrosos (`script`, `foreignObject`, `iframe`, `object`, `embed`, `applet`, `meta`), remueve todos los atributos `on*` y atributos `href`/`xlink:href` externos (`http:`, `https:`, `javascript:`, `data:text/html`).
- `sanitizeBatchFilename(raw: string, fallbackIndex: number): string`: elimina traversals (`..`, `/`, `\`), caracteres de control, prefijos de fórmula (`=`, `+`, `-`, `@`), caracteres reservados de SO y nombres reservados Windows; devuelve slug ASCII/UTF-8 seguro ≤ 80 chars.
- `classifyScannedPayload(rawText: string): ScanInspectionResult`: detecta esquema y tipo semántico (`url`, `wifi`, `whatsapp`, `vcard`, `bank`, `calendar`, `geo`, `comms`), marca `riskLevel: 'danger'` para `javascript:`, `data:`, `vbscript:`, `file:` y nunca devuelve HTML sin escapar.
