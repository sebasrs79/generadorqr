# Contract: `window.QRToolEngine` v3 & URL Query Initialization

**Module**: `src/core/bridge.ts` | **Feature**: `001-v3-modular-suite`

## 1. Objeto Global `window.QRToolEngine`

Conserva compatibilidad hacia atrás con v2 (`index.html`) y amplía soporte completo al esquema v3.

```ts
export interface QRToolEngineV3 {
  readonly version: '3.0.0';
  readonly standards: readonly ['ISO/IEC 18004', 'ISO 9241-110', 'ISA-101', 'ISO/IEC 27001'];

  getState(): QRProjectState;
  loadState(stateObj: unknown): boolean;
  importLogo(blobOrDataUrl: Blob | File | string, fileName?: string): Promise<boolean>;
  removeLogo(): void;
  exportVectorSVG(): Promise<string>;
  exportRasterBlob(resolution?: 512 | 1024 | 2048 | 4096, format?: 'png' | 'webp' | 'jpeg'): Promise<Blob>;
  applyPreset(presetId: string): boolean;
}
```

### Reglas de Validación en Frontera
- `loadState(stateObj)` acepta tanto un objeto `QRProjectState` v3 como un snapshot legado v2 (`state.style.dotColor`, `state.tabData.url`, etc.), normalizándolo mediante un *type guard* seguro que rechaza claves de prototype pollution (`__proto__`, `constructor`, `prototype`) y colores HEX inválidos. Retorna `true` si aplicó el estado o `false` si fue rechazado.
- `importLogo(blobOrDataUrl, fileName)` valida tipo MIME (`image/png`, `image/jpeg`, `image/webp`, `image/svg+xml`), tamaño `<= 5 MB`, sanea SVGs antes de cargarlos, fuerza `errorLevel = 'H'` y persiste el `Blob` en IndexedDB.

## 2. Eventos de Bus (`window`)

### Entrada: `tool:qr-import`
```ts
export interface QRImportEventDetail {
  logo?: Blob | File | string;
  fileName?: string;
  state?: unknown;
  data?: string;
  tab?: PayloadTabId;
  preset?: string;
}
```
- Al recibirse `window.dispatchEvent(new CustomEvent('tool:qr-import', { detail }))`:
  - Si `detail.state` existe -> invoca `loadState(detail.state)`.
  - Si `detail.logo` existe -> invoca `importLogo(detail.logo, detail.fileName)`.
  - Si `detail.data` existe -> actualiza `activeTab` (default `'url'`) y `tabData.url.text = detail.data`.
  - Si `detail.preset` existe -> aplica el preset correspondiente por ID.

### Salida: `tool:qr-updated`
```ts
export interface QRUpdatedEventDetail {
  version: '3.0.0';
  state: QRProjectState;
  diagnostic: Pick<QRDiagnosticReport, 'minContrastRatio' | 'isContrastCompliant' | 'isInvertedPolarity' | 'quietZoneModules' | 'effectiveEcc'>;
  timestamp: number;
}
```
- Se emite tras cada actualización consolidada del estado (debounced para evitar inundar oyentes externos).

## 3. Parámetros de URL al Arrancar (`URLSearchParams`)

Al montar la aplicación, `parseInitialUrlParams(window.location.search)` lee de forma segura (solo texto plano, nunca inyección HTML):

| Parámetro | Comportamiento |
|---|---|
| `?tab=url\|wifi\|whatsapp\|vcard\|bank\|calendar\|geo\|comms` | Activa la pestaña especificada |
| `?data=<texto>` o `?url=<texto>` | Rellena `tabData.url.text` |
| `?ssid=<ssid>&pass=<pass>&enc=WPA\|WPA2\|SAE\|WEP\|nopass&hidden=true\|false` | Rellena `tabData.wifi` (y activa `wifi` si `tab` no se indicó) |
| `?wa=<phone>&msg=<msg>` | Rellena `tabData.whatsapp` |
| `?cbu=<22digits>&alias=<alias>&titular=<name>` | Rellena `tabData.bank` |
| `?lat=<lat>&lng=<lng>` | Rellena `tabData.geo` |
| `?preset=<presetId>` | Aplica uno de los 10 presets integrados |
| `?theme=dark\|light` | Aplica el tema HMI inicial |
| `?frame=none\|scan-me\|free-wifi\|view-menu\|pay-here\|schedule&label=<texto>` | Configura Marco CTA inicial |
