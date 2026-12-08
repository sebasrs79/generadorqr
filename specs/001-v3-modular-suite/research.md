# Technical Research & Architectural Decisions: Generador de Códigos QR Pro (v3 Modular Suite)

**Feature**: `001-v3-modular-suite` | **Date**: 2026-12-08

## 1. Arquitectura de Estado Único y Undo/Redo (`typescript-mastery`)
- **Decision**: Implementar un store único en Zustand (`src/store/useQRStore.ts`) con middleware propio de historial inmutable (*ring buffer* de 40 estados, garantizando el mínimo constitucional de 30 estados) y discriminación estricta de acciones (`past`, `present`, `future`) separando el estado editable del proyecto (`QRProjectState`) del estado transitorio de UI/diagnóstico (`QRDiagnosticReport`, `toast`, `activeView`).
- **Rationale**: Resuelve definitivamente el bug legado #1 de desincronización al restaurar desde historial: al ser `QRProjectState` la única fuente de verdad, todos los formularios controlados, pestañas, colores, esquinas, marco CTA y logo se rehidratan sincrónicamente al ejecutar `loadState()` o `undo()`/`redo()`. Un middleware custom en TypeScript estricto (sin `any` y sin librería externa adicional) mantiene la lista de dependencias 100% ceñida a la constitución y permite agrupar ráfagas de tipeo (*coalescing* con ventana de 400 ms) para no saturar los 30+ niveles de historial con cada tecla.
- **Alternatives considered**:
  - `zundo` (descartado para no introducir dependencias fuera del stack estricto constitucional).
  - React Context + `useReducer` (descartado por re-renders masivos y exigencia explícita de Zustand).

## 2. Cálculo Exacto de Quiet Zone ISO/IEC 18004 y Versión de Matriz
- **Decision**: Calcular la versión estimada $V \in [1..40]$ en `src/core/standards.ts` a partir de la longitud en bytes UTF-8 del payload y la tabla oficial de capacidad en modo Byte de ISO/IEC 18004 para cada nivel ECC (`L`, `M`, `Q`, `H`), derivar los módulos por lado $M = 17 + 4V$ y calcular el margen real en píxeles mediante `marginPx = Math.ceil((size * 4) / (M + 8))`.
- **Rationale**: El `3.5%` fijo del v2 producía menos de 4 módulos en símbolos de versión baja (ej. V1 de 21 módulos requiere $4 / 29 \approx 13.8\%$ del ancho total) comprometiendo la detección óptica en lectores industriales. La fórmula garantiza matemáticamente $\ge 4$ módulos de Quiet Zone en cualquier resolución (`400px` preview o `512..4096px` export).
- **Alternatives considered**:
  - Margen porcentual fijo (rechazado por incumplir ISO/IEC 18004).
  - Segunda librería de generación de matriz QR (innecesario; la tabla de capacidades ISO/IEC 18004 modo Byte ocupa < 40 líneas de constantes puras y es determinista).

## 3. Luminancia WCAG 2.1, Polaridad Invertida y Distancia de Escaneo
- **Decision**: Implementar `src/core/standards.ts` como módulo 100% puro:
  - Luminancia relativa sRGB ($L = 0.2126R + 0.7152G + 0.0722B$) y ratio $(L_{max}+0.05)/(L_{min}+0.05)$.
  - Evaluación del peor contraste considerando: color sólido o ambos extremos del degradado, más colores independientes de marco exterior y punto interior de esquinas frente al color de fondo (cuando fondo transparente está activo, se evalúa contra fondo de referencia claro `#FFFFFF` y se advierte que el contraste final depende del soporte de impresión).
  - Polaridad invertida: marcar `isInvertedPolarity = !transparentBg && luminance(bg) <= Math.max(luminance(fg1), luminance(fg2))` y disparar advertencia explícita aun cuando el ratio supere `4.5:1`.
  - Distancia de escaneo óptica (regla 10:1 ajustada por densidad): $\text{minSizeCm}(d) = \max\left(\frac{d}{10},\; (M + 8) \times 0.04 \times \frac{d}{30}\right)$ para $d \in \{30\text{ cm}, 100\text{ cm}, 300\text{ cm}\}$, expresado en cm con 1 decimal.
- **Rationale**: Corrige el bug legado #4 (falso positivo en QR claro sobre fondo oscuro) y entrega guía física actionable para imprenta y señalética.
- **Alternatives considered**: Regla fija `d / 10` sin factor de densidad (descartada porque subestima el tamaño mínimo en vCards densas o URLs largas).

## 4. Compositor de Marcos CTA, Fondo Transparente y Exportación Vectorial (SVG & PDF)
- **Decision**: Construir `src/core/frameComposer.ts` como compositor SVG puro basado en `DOMParser` / construcción XML segura (sin concatenación cruda sin escape):
  1. Solicita a `qr-code-styling` el SVG vectorial nativo (con Quiet Zone real y logo embebido como `data:` URI pre-recortado/saneado).
  2. Inyecta el SVG del QR dentro de un `<svg viewBox="0 0 W H">` contenedor que dibuja el Marco CTA vectorial (borde con radio configurable, banda superior o inferior de etiqueta CTA con tipografía sans-serif de sistema embebible en SVG/PDF, texto escapado XML) y preserva canal alfa real cuando `transparentBg === true`.
  3. Para exportaciones raster (`PNG`, `WebP`, `JPEG` a `512..4096px`), rasteriza el SVG compuesto en `<canvas>` a la resolución destino (en JPEG pinta primero fondo blanco `#FFFFFF` si estaba transparente e informa al usuario).
  4. Para **PDF vectorial real** (`src/services/exporter.ts` con `jspdf` + `svg2pdf.js`), inserta el árbol `<svg>` compuesto directamente vía `svg2pdf()` en unidades de milímetros (`unit: 'mm'`) sin rasterizar la matriz QR:
     - Modo 1 (Individual): documento del tamaño exacto `[widthMm, heightMm]` + margen configurable.
     - Modo 2 (Cartel A5/A4): página `a5` o `a4` con encabezado, QR vectorial centrado y bloque tipográfico inferior con resumen legible (ej. SSID/seguridad o Alias/CBU/Titular).
     - Modo 3 (Planilla Stickers A4): página `a4` (`210 × 297 mm`) con grilla configurable (`cols × rows`, ej. `3×4`), cálculo de celda útil y líneas guía de corte punteadas vectoriales (`setLineDashPattern`).
- **Rationale**: Garantiza escalabilidad infinita en SVG y PDF para imprenta, cero enlaces externos en los SVG exportados (cumpliendo Criterio MCP del Hito 2) y fidelidad exacta en milímetros.
- **Alternatives considered**: Rasterizar PNG e incrustarlo en `jsPDF.addImage()` (rechazado por incumplir el requisito de PDF vectorial real con `svg2pdf.js`).

## 5. Web Workers (`verify.worker.ts` y `batch.worker.ts`) sin Bloqueo del Hilo Principal
- **Decision**:
  - `src/workers/verify.worker.ts`: recibe `ImageData` (buffer transferible `Uint8ClampedArray.buffer`) del canvas de vista previa (tras debounce de `120 ms`) junto con `expectedPayload`. Ejecuta `jsQR(data, width, height, { inversionAttempts: 'attemptBoth' })` y valida coincidencia exacta (`decoded.data === expectedPayload`). Para el **Test de Estrés**, aplica en el propio worker un kernel de desenfoque gaussiano 3×3 + compresión de contraste al 55% sobre los píxeles y re-ejecuta `jsQR`, reportando `stressPassed: boolean`.
  - `src/workers/batch.worker.ts`: ejecuta la generación masiva CSV/Lista -> `JSZip` por lotes. Dado que `qr-code-styling` utiliza `document.createElement` para Canvas en algunos navegadores cuando corre en Worker puro, la estrategia segura es: (a) parsear CSV, sanear nombres de archivo, deduplicar colisiones, ensamblar el archivo ZIP con `JSZip` y reportar progreso/cancelación dentro de `batch.worker.ts`, y (b) si `OffscreenCanvas` o el modo SVG puro sin DOM permite generar el SVG/raster directamente en el worker se hace allí; si `qr-code-styling` requiere DOM para SVG/Canvas, el worker orquesta la cola por chunks cooperativos o usa la generación vectorial pura de la matriz + `OffscreenCanvas` (en el Hito 4 se verificará en Chromium real vía Playwright para garantizar 0 bloqueos del hilo principal y generación real en worker).
- **Rationale**: Evita congelamiento de UI durante decodificación óptica y lotes de decenas/cientos de QRs, soportando cancelación limpia (`AbortController` / mensaje `CANCEL`).
- **Alternatives considered**: Ejecutar `jsQR` o `JSZip` en el hilo principal (rechazado por violar la constitución y degradar FPS en móviles).

## 6. Persistencia IndexedDB (`idb-keyval`) y Migración de Esquema
- **Decision**: Utilizar `idb-keyval` en `src/services/storage.ts` con un `createStore('qr-suite-v3-db', 'kv')` dedicado y claves tipadas:
  - `history_records_v3`: array de `HistoryRecord` con miniatura (`Blob` WebP/PNG ~128px) y estado completo.
  - `logo_blobs_v3`: mapa/registro por `logoId` almacenando el `Blob` original para evitar duplicar base64 pesados en múltiples entradas del historial.
  - `custom_presets_v3`: array de `DesignPreset` definidos por el usuario.
  - `ui_preferences_v3`: tema (`dark` | `light`) y preferencias de exportación.
  - Migración automática de solo lectura (one-shot) desde `localStorage['qr_tool_engine_history_v2']` si existe, preservando registros previos del usuario sin romperlos.
- **Rationale**: Elimina el límite de 5 MB de `localStorage` (bug legado #2), soporta logos de alta resolución como `Blob` nativos y mantiene tiempos de lectura < 20 ms.
- **Alternatives considered**: Dexie.js (descartado por no pertenecer al stack estricto constitucional; `idb-keyval` está explícitamente mandatado).

## 7. Sistema Visual HMI ISA-101, Ergonomía e Interacciones (`impeccable-design`, `ui-ux-pro-max`, `taste-design-refinement`, `craft-interactions`)
- **Decision**:
  - **Dirección visual anti-AI slop**: Estética de instrumento industrial de precisión (dark HMI por defecto + modo claro calibrado). Cero degradados púrpura genéricos, cero sombras difusas excesivas (`shadow-2xl`), separación estructural mediante bordes nítidos de `1px` y contraste tonal por capas:
    - **Dark HMI (default)**: Base `#090d16`, Surface `#111827`, Elevated `#1a2234`, Subtle `#242f46`, Border `#2d3748`, Text Primary `#f8fafc`, Text Secondary `#94a3b8`, Primary Action `#4f46e5` (hover `#4338ca`, contraste blanco 6.3:1), Semánticos `#10b981` (ok), `#f59e0b` (warn), `#ef4444` (error), `#38bdf8` (info).
    - **Light Mode**: Base `#f8fafc`, Surface `#ffffff`, Elevated `#f1f5f9`, Border `#cbd5e1`, Text Primary `#0f172a`, Text Secondary `#475569`, Primary Action `#4338ca` (contraste blanco 8.6:1), manteniendo ≥ 4.5:1 en cada combinación.
  - **Tipografía offline-first (cero Google Fonts CDN)**: Pila sans-serif del sistema (`Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`) combinada con pila monoespaciada (`ui-monospace, "Cascadia Code", "SFMono-Regular", Menlo, Consolas, monospace`) con `font-variant-numeric: tabular-nums` para ratios WCAG, bytes, HEX, CBU y dimensiones en mm. (Se descarta el `@import` de Google Fonts sugerido por `ui-ux-pro-max` por cumplimiento estricto del Principio II constitucional).
  - **Ergonomía táctil y móvil**: Todos los botones, tabs, inputs, toggles y selectores primarios tienen `min-h-[48px]` (`>= 48px`) y `cursor-pointer`; barra fija *thumb-zone* en `< 960px` con `env(safe-area-inset-bottom)`.
  - **Microinteracciones GPU-only (`craft-interactions`)**: Transiciones explícitas (prohibido `transition-all`) solo sobre `transform` y `opacity` (y `background-color`/`border-color` donde corresponda), respuesta táctil `active:scale-[0.97]`, respeto estricto a `@media (prefers-reduced-motion: reduce)`, y 4 estados completos en toda vista (default, hover/focus-visible, loading/processing, empty state accionable).
- **Rationale**: Alinea la ergonomía HMI ISA-101 de v2 con un sistema de diseño profesional, accesible y sin jank en móviles de gama media.
- **Alternatives considered**: Framer Motion (descartado para no agregar dependencias fuera del stack estricto; CSS composited transforms + WAAPI alcanzan 60/120 fps con 0 KB extra).

## 8. Seguridad Client-Side y Sanitización Defensiva (`cybersecurity-expert`)
- **Decision**: Aplicar defensa en profundidad en los 4 vectores de entrada no confiable de la aplicación:
  1. **Lector / Clonador QR (`src/services/scanner.ts`)**:
     - Todo payload decodificado se renderiza exclusivamente como texto React (prohibido `dangerouslySetInnerHTML`, `innerHTML`, `eval`).
     - Clasificador estricto de esquemas URI: solo `https:` y `http:` pueden ofrecer botón opcional "Abrir enlace" (nunca automático, con confirmación visual de dominio y `target="_blank" rel="noopener noreferrer nofollow"`).
     - Esquemas peligrosos (`javascript:`, `data:`, `vbscript:`, `file:`, `blob:`) disparan banner de alerta roja (`riskLevel: 'danger'`) y bloquean cualquier acción de navegación.
  2. **Modo Lote CSV (`src/workers/batch.worker.ts` y `src/components/batch/`)**:
     - Parser RFC-4180 puro sin ejecución dinámica.
     - Protección contra **CSV Formula Injection** (OWASP): detectar valores que comiencen con `=`, `+`, `-`, `@`, `\t`, `\r`; neutralizar en resúmenes/metadatos y advertir al usuario.
     - Sanitización estricta de nombres de archivo ZIP: eliminar `../`, `..\`, barras `/\`, caracteres de control ASCII `< 0x20`, caracteres reservados `<>:"|?*`, prefijos de fórmula y nombres reservados de Windows (`CON`, `PRN`, `AUX`, `NUL`, `COM1-9`, `LPT1-9`), truncar a 80 caracteres y deduplicar colisiones (`archivo-2.png`).
  3. **Carga de Logos SVG (`src/core/qrEngine.ts` / `src/services/sanitizer.ts`)**:
     - Validar tipo MIME y tamaño máximo (5 MB).
     - Para `image/svg+xml`, parsear con `DOMParser`, eliminar nodos `<script>`, `<foreignObject>`, `<iframe>`, `<object>`, `<embed>`, `<meta>`, atributos `on*`, y cualquier `href`/`xlink:href` que no sea ancla interna `#id`; rechazar SVGs con `parsererror`.
  4. **Importación JSON y Parámetros URL (`src/core/bridge.ts`, `src/services/storage.ts`)**:
     - Validar con *type guards* estrictos de TypeScript (cero `as any`), rechazando claves de prototype pollution (`__proto__`, `constructor`, `prototype`) y acotando rangos numéricos y colores HEX (`/^#[0-9A-Fa-f]{6}$/`).
- **Rationale**: Elimina vectores DOM-XSS, Stored-XSS (vía IndexedDB/JSON), SVG-XSS, CSV Injection y Zip Slip / Path Traversal sin requerir backend ni dependencias externas.
- **Alternatives considered**: Confiar en el escape nativo sin sanitizar SVG o nombres de archivo ZIP (rechazado: los SVG embebidos y nombres en ZIP requieren sanitización explícita).

## 9. PWA Offline-First y Despliegue en GitHub Pages
- **Decision**: Configurar `vite.config.ts` con `base: './'` y `VitePWA({ registerType: 'autoUpdate', includeAssets: ['generadorqr.png', 'pwa-192x192.png', 'pwa-512x512.png'], workbox: { globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'] } })`, generando iconos locales `192×192` y `512×512` a partir de `generadorqr.png` en `public/`. Crear `.github/workflows/deploy.yml` usando `actions/configure-pages`, `actions/upload-pages-artifact` y `actions/deploy-pages` en push a `main`.
- **Rationale**: Garantiza portabilidad exacta en `https://sebasrs79.github.io/generadorqr/` y operación 100% offline tras la primera visita.
- **Alternatives considered**: `base: '/generadorqr/'` absoluto (descartado porque la constitución exige `base: './'` para portabilidad total).
