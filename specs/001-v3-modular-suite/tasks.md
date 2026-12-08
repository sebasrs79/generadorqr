---

description: "Executable milestone-ordered task list for Generador de Códigos QR Pro (v3 Modular Suite)"
---

# Tasks: Generador de Códigos QR Pro (v3 Modular Suite)

**Input**: Design documents from `specs/001-v3-modular-suite/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/`, `quickstart.md`) + `.specify/memory/constitution.md` v2.0.0 + `WORKFLOW.md`

**Prerequisites**: `plan.md` (required), `spec.md` (required), `research.md`, `data-model.md`, `contracts/`, `quickstart.md`

**Organization**: Tareas organizadas en Setup + Foundational + las 4 User Stories alineadas 1-a-1 con los 4 Hitos secuenciales de `PROJECT_SPEC.md` y `WORKFLOW.md`. **Regla constitucional:** NO iniciar Hito `N+1` sin aprobar Build Gate (`npx tsc --noEmit`, `npm run build`), MCP Browser Gate (`playwright` + `chrome-devtools`), registro en `agentmemory` y aprobación explícita del usuario.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Puede ejecutarse en paralelo (archivos distintos, sin dependencia en tareas incompletas).
- **[Story]**: Historia de usuario / hito al que pertenece (`[US1]`=Hito 1, `[US2]`=Hito 2, `[US3]`=Hito 3, `[US4]`=Hito 4).
- Toda tarea incluye rutas exactas de archivo y restricciones verificables.

---

## Phase 1: Setup (In-Place Vite + React + TypeScript Strict + Tailwind Infrastructure)

**Purpose**: Inicializar la estructura modular *in-place* en `"Z:\Proyectos PROG\Generador-QR"` conservando intactos `.git/`, `.specify/`, `README.md`, `WORKFLOW.md` y `.gitignore`.

- [ ] T001 Verify root `.gitignore` exists and create `package.json` with strict approved npm stack (`react`, `react-dom`, `zustand`, `idb-keyval`, `qr-code-styling`, `jsqr`, `jszip`, `jspdf`, `svg2pdf.js`, `lucide-react`, devDeps `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `postcss`, `autoprefixer`, `vite-plugin-pwa`, `@types/react`, `@types/react-dom`) without Next.js or external CDNs in `package.json`
- [ ] T002 [P] Configure TypeScript strict mode (`"strict": true`, `"noUncheckedIndexedAccess": true`, `"noEmit": true`, `"isolatedModules": true`, `"jsx": "react-jsx"`) in `tsconfig.json` and `tsconfig.node.json`
- [ ] T003 [P] Configure Vite build (`base: './'`, React plugin, worker format `'es'`) in `vite.config.ts`
- [ ] T004 [P] Configure Tailwind CSS (`darkMode: 'class'`, HMI slate/indigo/emerald tokens, `min-h-touch: 48px`) and PostCSS in `tailwind.config.ts` and `postcss.config.js`
- [ ] T005 [P] Copy static icon asset `generadorqr.png` into `public/generadorqr.png` and create modular Vite entry `index.html` with zero CDN scripts, zero `document.write()`, and absolute Open Graph / Twitter Card URLs pointing to `https://sebasrs79.github.io/generadorqr/` in `index.html`
- [ ] T006 Run `npm install` in `"Z:\Proyectos PROG\Generador-QR"` and verify clean `package-lock.json` resolution without altering protected files

---

## Phase 2: Foundational (Blocking Core Types, Design Tokens, Sanitizer & Unified Store)

**Purpose**: Infraestructura troncal que bloquea las 4 historias de usuario: tipos estrictos con uniones discriminadas, tokens HMI Dark/Light GPU-safe, sanitizador AppSec y store único Zustand con Undo/Redo.

**⚠️ CRITICAL**: Ninguna historia de usuario puede comenzar hasta completar esta fase.

- [ ] T007 Create complete TypeScript strict domain types, discriminated unions (`PayloadTabId`, `WifiEncryption`, `CommsChannel`, `DotShape`, `CornerSquareShape`, `CornerDotShape`, `ColorMode`, `ErrorCorrectionLevel`, `LogoCropShape`, `CtaFrameTemplate`, `EmbeddedIconId`, `QRProjectState` with `schemaVersion: 3`, `QRDiagnosticReport`, `HistoryRecord`, `DesignPreset`, `BatchJobItem`, `ScanInspectionResult`, `ExportedConfigV3`) and `assertNever` helper in `src/core/types.ts`
- [ ] T008 [P] Implement HMI ISA-101 design tokens (dark mode default `#090d16`/`#111827`/`#1a2234` + light mode `#f8fafc`/`#ffffff`/`#f1f5f9`), system sans/mono typography with `tabular-nums`, alpha checkerboard utility, touch targets `>= 48px`, explicit GPU-only transitions (`transform`, `opacity` — zero `transition-all`), and `@media (prefers-reduced-motion: reduce)` in `src/index.css`
- [ ] T009 [P] Implement foundational AppSec defensive utilities (`sanitizeSvgMarkup` via `DOMParser` stripping `<script>`/`<foreignObject>`/`on*`/external `href`, `isSafeHexColor`, prototype-pollution key guard, `sanitizeBatchFilename` stripping `..`/`/`/`\`/control chars/Windows reserved names/CSV prefixes `= + - @ \t \r` truncated to 80 chars, and `classifyScannedPayload` allowlisting URI schemes and flagging `javascript:`/`data:`/`vbscript:`/`file:`) in `src/services/sanitizer.ts`
- [ ] T010 Implement single source-of-truth Zustand store with immutable Undo/Redo ring buffer (`>= 30` states, cap 40, 400 ms coalescing for rapid typing), automatic ECC `'H'` enforcement when `logo.active === true`, atomic `loadState()`, theme toggle (`dark` default / `light`), toast queue, and `activeView` (`editor` | `scanner` | `batch`) in `src/store/useQRStore.ts`

**Checkpoint**: Fundamento compilable con `npx tsc --noEmit`. Listo para ejecutar Hito 1 (US1).

---

## Phase 3: User Story 1 — Core Modular Suite, 8 Payloads, ISO/WCAG, IndexedDB & Bridge v3 (Priority: P1 — Hito 1) 🎯 MVP

**Goal**: Entregar la base modular completa resolviendo los 7 bugs legados: 8 payloads validados, Quiet Zone dinámica real ≥ 4 módulos, contraste WCAG + alerta de polaridad invertida + calculadora de distancia, preview debounced a `400px`/`120ms`, historial IndexedDB con miniaturas + JSON import/export, `window.QRToolEngine` v3 + URL params y UI HMI Dark/Light responsive.

**Independent Test**: Guardar un QR Wi-Fi y un QR Banco Argentina (CBU/CVU validado) en IndexedDB, restaurar el Wi-Fi comprobando sincronización exacta de pestaña y campos, verificar alerta de Polaridad Invertida, Undo/Redo `Ctrl+Z`/`Ctrl+Y`, `window.QRToolEngine.getState()` y 0 errores de consola / 0 scroll horizontal en `1440×900` y `390×844`.

### Core Algorithms & Services for US1

- [ ] T011 [P] [US1] Implement official Argentine CBU/CVU mathematical validator (`validateCbuCvu`: exact 22 numeric digits, Block 1 weights `[7,1,3,9,7,1,3]` pos `0..6` verifying digit `7`, Block 2 weights `[3,9,7,1,3,9,7,1,3,9,7,1,3]` pos `8..20` verifying digit `21`, structured block error messages) in `src/core/cbuValidator.ts`
- [ ] T012 [P] [US1] Implement pure ISO/IEC 18004 & WCAG 2.1 standards engine (UTF-8 byte length, Byte-mode QR version table `V=1..40` per ECC `L/M/Q/H`, `M = 17 + 4V`, dynamic Quiet Zone `marginPx = Math.ceil((size * 4) / (M + 8))`, relative luminance, worst-case gradient/corner contrast ratio `>= 4.5:1`, inverted polarity check `!transparentBg && luminance(bg) <= maxFgLuminance`, and scan distance calculator in cm for `30 cm`, `1 m`, `3 m`) in `src/core/standards.ts`
- [ ] T013 [P] [US1] Implement typed compilers and validators for all 8 payload types (`url` with byte/saturation indicator, `wifi` with WPA/WPA2/SAE/WEP/nopass & ISO escaping, `whatsapp` E.164 + encoded text, `vcard` 3.0, `bank` integrating `validateCbuCvu` + Alias/Titular/CUIT/Entidad/Link, `calendar` `BEGIN:VEVENT` with `end >= start`, `geo` with Google Maps `@lat,lng` and `?q=lat,lng` extractor, `comms` `mailto:`/`SMSTO:`/`tel:`) using exhaustive `assertNever` in `src/core/payloadBuilder.ts`
- [ ] T014 [US1] Implement `qr-code-styling` engine wrapper supporting debounced `400px` live preview, dynamic ISO Quiet Zone margin injection, forced ECC `'H'` when logo is active, and high-resolution (`512`/`1024`/`2048`/`4096px`) raster & pure SVG generation in `src/core/qrEngine.ts` (depends on T012, T013)
- [ ] T015 [P] [US1] Implement IndexedDB persistence service via `idb-keyval` (`createStore('qr-suite-v3-db', 'kv')`) for `history_records_v3` (with `128×128` thumbnail `Blob`), `logo_blobs_v3`, `custom_presets_v3`, `ui_preferences_v3`, one-shot non-destructive migration from `localStorage['qr_tool_engine_history_v2']`, and validated `.json` export/import (`ExportedConfigV3` type guard rejecting > 10 MB or unsafe keys) in `src/services/storage.ts`
- [ ] T016 [US1] Implement base multi-format export service (PNG/WebP/JPEG at `512`/`1024`/`2048`/`4096px`, pure SVG download, clipboard PNG copy with capability fallback, and history auto-archiving with thumbnail generation) in `src/services/exporter.ts` (depends on T014, T015)
- [ ] T017 [US1] Implement `window.QRToolEngine` v3 interoperability bridge (`version: '3.0.0'`, `getState()`, `loadState()` supporting v2/v3 normalization, `importLogo()`, `removeLogo()`, `exportVectorSVG()`, `exportRasterBlob()`, `applyPreset()`, `tool:qr-import` listener, debounced `tool:qr-updated` emitter, and `parseInitialUrlParams(window.location.search)`) in `src/core/bridge.ts` (depends on T010, T014, T015, T016)

### HMI Layout, 8 Payload Forms, Live Preview & History UI for US1

- [ ] T018 [P] [US1] Create HMI layout shell components (`HeaderHMI` with compliance badges & Undo/Redo buttons, `ThemeToggle` dark/light `>= 48px`, `ViewTabs` switcher, `MobileThumbBar` fixed `< 960px` with safe-area padding, `ToastHost` ARIA `role="status"`, and `FooterHMI` displaying `© 2026 Sebastian Raul Saldias`) in `src/components/layout/HeaderHMI.tsx`, `src/components/layout/ThemeToggle.tsx`, `src/components/layout/MobileThumbBar.tsx`, `src/components/layout/ToastHost.tsx`, and `src/components/layout/FooterHMI.tsx`
- [ ] T019 [P] [US1] Create payload navigation bar and first 4 validated forms (`UrlForm` with quick chips + byte/saturation meter, `WifiForm` with WPA/WPA2/WPA3-SAE/WEP/nopass + password toggle + hidden switch, `WhatsAppForm` with searchable country code selector, `VCardForm` 3.0) with `>= 48px` controls in `src/components/payloads/PayloadTabs.tsx`, `src/components/payloads/UrlForm.tsx`, `src/components/payloads/WifiForm.tsx`, `src/components/payloads/WhatsAppForm.tsx`, and `src/components/payloads/VCardForm.tsx`
- [ ] T020 [P] [US1] Create remaining 4 validated payload forms (`BankForm` with live 22-digit CBU/CVU mathematical validation badge + Alias/Titular/CUIT/Entidad/Link, `CalendarForm` VEVENT with start/end validation, `GeoForm` with Google Maps URL paste auto-extractor, `CommsForm` Email/SMS/Tel switcher) in `src/components/payloads/BankForm.tsx`, `src/components/payloads/CalendarForm.tsx`, `src/components/payloads/GeoForm.tsx`, and `src/components/payloads/CommsForm.tsx`
- [ ] T021 [US1] Create base visual controls panel (dot shape, solid/linear/radial gradient, background color, Quiet Zone switch, ECC selector with logo lock indicator) in `src/components/studio/StudioPanel.tsx`
- [ ] T022 [US1] Create sticky optical preview column (`LivePreview` debounced `120ms` at `400px`, `DiagnosticsPanel` showing dynamic Quiet Zone modules, ECC, bytes, WCAG ratio, explicit *Polaridad Invertida* warning, and scan distance table for 30 cm / 1 m / 3 m, and `ExportPanel` for PNG/WebP/JPEG/SVG + resolution + copy) in `src/components/preview/LivePreview.tsx`, `src/components/preview/DiagnosticsPanel.tsx`, and `src/components/preview/ExportPanel.tsx`
- [ ] T023 [US1] Create IndexedDB history panel displaying generated thumbnails, timestamp, payload badge, full atomic restore button, delete/clear controls, and `.json` config export/import buttons in `src/components/history/HistoryPanel.tsx`
- [ ] T024 [US1] Wire root application shell (`App.tsx` with `Ctrl+Z`/`Ctrl+Y` shortcuts and hydration from IndexedDB + URL params) and entry bootstrap (`main.tsx` registering `window.QRToolEngine` v3) in `src/App.tsx` and `src/main.tsx`

### Hito 1 Verification Gate (Mandatory before Hito 2)

- [ ] T025 [US1] Execute Hito 1 Build Gate (`npx tsc --noEmit`, `npm run build`), run MCP `playwright` + `chrome-devtools` verification against `npm run preview` (0 console errors, 0 failed network requests, 0 horizontal scroll at `1440×900` & `390×844`, dark/light toggle, Wi-Fi + CBU IndexedDB save/restore sync E2E, inverted polarity alert, `window.QRToolEngine` v3), save verified state in `agentmemory`, and PAUSE for user confirmation

**Checkpoint (Hito 1 — MVP)**: Suite modular v3 operativa, verificada en navegador real y lista para commit `feat(hito-1): ...`.

---

## Phase 4: User Story 2 — Estudio Visual Pro, Fondo Transparente, Marcos CTA, Logo y Presets (Priority: P2 — Hito 2)

**Goal**: Incorporar personalización avanzada por capa (colores independientes de puntos y esquinas), fondo transparente real con grilla de ajedrez, Marcos CTA vectoriales integrados en preview y exportación, Motor de Logo Pro con recorte/halo/galería de 10 iconos SVG locales y 10 presets profesionales + presets personalizados en IndexedDB.

**Independent Test**: Aplicar 1 Preset + Marco CTA editable + Icono SVG de la galería local con color personalizado (verificando bloqueo ECC `H`) + fondo transparente, exportar SVG y validar que contiene el marco y el logo embebidos sin enlaces externos.

- [ ] T026 [P] [US2] Create catalog of 10 built-in professional `DesignPreset` definitions (using `satisfies`) and embedded local gallery of 10 clean inline SVG icons (`wifi`, `whatsapp`, `bank`, `location`, `calendar`, `instagram`, `youtube`, `linkedin`, `web`, `phone`) with dynamic color tinting and zero external URLs in `src/core/presets.ts`
- [ ] T027 [US2] Implement vector CTA Frame & Logo Crop compositor (`composeFramedSvg` for all 6 templates `none`/`scan-me`/`free-wifi`/`view-menu`/`pay-here`/`schedule` with XML-escaped editable label, `frameColor`, `textColor`, `borderRadius`, real alpha background support, and `applyLogoCropShape` generating square/rounded/circle data URLs after SVG sanitization) in `src/core/frameComposer.ts` (depends on T009, T014)
- [ ] T028 [US2] Extend `src/core/qrEngine.ts` and `src/services/exporter.ts` to apply independent `cornerSquareColor` & `cornerDotColor`, real transparent background (`transparentBg`) with automatic `#FFFFFF` fallback warning on JPEG export, and unified `frameComposer` output across preview, SVG, and raster exports
- [ ] T029 [P] [US2] Create independent Dots/Gradients and Corners/Transparent-Background studio controls (color pickers + HEX inputs + quick swatches + transparent alpha switch) in `src/components/studio/DotsGradientSection.tsx` and `src/components/studio/CornersBackgroundSection.tsx`
- [ ] T030 [P] [US2] Create CTA Frame editor component (6 templates, editable label max 32 chars, frame color, text color, border radius slider `0..32px`) in `src/components/studio/CtaFrameEditor.tsx`
- [ ] T031 [P] [US2] Create Pro Logo Engine component (drag & drop with MIME/5MB/SVG sanitization, crop shape selector `square`/`rounded`/`circle`, size `15%–40%` & halo `0–16px` sliders, forced ECC `H` lock badge, and 10-icon local SVG gallery with color picker) in `src/components/studio/LogoEngineSection.tsx`
- [ ] T032 [P] [US2] Create 1-click Presets Bar component (10 built-in presets with color swatches + "Guardar preset actual" form + delete custom presets persisted via `storage.ts`) in `src/components/studio/PresetsBar.tsx`
- [ ] T033 [US2] Integrate `PresetsBar`, `DotsGradientSection`, `CornersBackgroundSection`, `CtaFrameEditor`, `LogoEngineSection`, and checkerboard alpha canvas backdrop into `src/components/studio/StudioPanel.tsx` and `src/components/preview/LivePreview.tsx`

### Hito 2 Verification Gate (Mandatory before Hito 3)

- [ ] T034 [US2] Execute Hito 2 Build Gate (`npx tsc --noEmit`, `npm run build`), run MCP `playwright` + `chrome-devtools` verification (apply Preset + CTA Frame + Gallery SVG icon, verify ECC H lock, checkerboard transparency, exported SVG contains embedded frame & logo with 0 external URLs, 0 console errors, 0 horizontal scroll at `1440×900` & `390×844`), save verified state in `agentmemory`, and PAUSE for user confirmation

**Checkpoint (Hito 2)**: Estudio Visual Pro completo y verificado; listo para commit `feat(hito-2): ...`.

---

## Phase 5: User Story 3 — Verificador Óptico Real (`jsQR` Worker) y Lector / Clonador Seguro (Priority: P3 — Hito 3)

**Goal**: Integrar auto-decodificación óptica real en Web Worker tras cada cambio debounced, botón "Test de Estrés" (blur + contraste reducido) y vista completa **Escanear / Clonar QR** (archivo, `Ctrl+V`, cámara `getUserMedia`) con sanitización AppSec estricta e importación al editor.

**Independent Test**: Verificar semáforo verde real en QR normal, forzar blanco sobre blanco confirmando cambio real a fallo de lectura óptica, ejecutar Test de Estrés, y escanear tanto un QR legítimo (importándolo al editor) como un QR con `javascript:alert(1)` (confirmando alerta roja sin ejecución).

- [ ] T035 [P] [US3] Implement dedicated optical verification Web Worker (`VERIFY` with transferable RGBA `ArrayBuffer` + `jsQR` exact match against `expectedPayload`, and `STRESS_TEST` applying 3×3 Gaussian blur + 55% contrast compression before re-decoding with `jsQR`) per `contracts/workers-protocol.md` in `src/workers/verify.worker.ts`
- [ ] T036 [P] [US3] Implement QR Scanner & Cloner service (`decodeImageFile`, `decodeClipboardEvent`, `startCameraScan` via `getUserMedia` + `requestAnimationFrame` decoding loop with clean stream teardown, and structured payload parser mapping scanned text to `PayloadTabId` + `Partial<PayloadDataMap>` via `sanitizer.classifyScannedPayload`) in `src/services/scanner.ts` (depends on T009)
- [ ] T037 [US3] Create real-time optical verification traffic-light badge (`✓ Decodificado y verificado` / `✗ Fallo de lectura óptica` / `Verificando...`) and **"Test de Estrés"** action button connected to `verify.worker.ts` with monotonic `requestId` race protection in `src/components/preview/OpticalVerifierBadge.tsx` and integrate into `src/components/preview/LivePreview.tsx` and `src/components/preview/DiagnosticsPanel.tsx`
- [ ] T038 [US3] Create **Escanear / Clonar QR** workspace UI supporting image upload dropzone, global `Ctrl+V` image paste listener, live webcam scanner with permission error fallback, safe plain-text raw payload inspector (zero `dangerouslySetInnerHTML`), security alert banner for dangerous URI schemes (`javascript:`, `data:`, `vbscript:`), detected type badge, and **"Importar al Editor"** button in `src/components/scanner/ScannerWorkspace.tsx`
- [ ] T039 [US3] Connect `ScannerWorkspace` view route/tab inside `src/App.tsx` and `src/components/layout/HeaderHMI.tsx`

### Hito 3 Verification Gate (Mandatory before Hito 4)

- [ ] T040 [US3] Execute Hito 3 Build Gate (`npx tsc --noEmit`, `npm run build`), run MCP `playwright` + `chrome-devtools` verification (verify positive `jsQR` worker match on valid QR, real failure on `#FFFFFF` over `#FFFFFF`, Stress Test execution, Scanner upload decoding + dangerous `javascript:` scheme alert + "Importar al Editor" flow, 0 console errors, 0 horizontal scroll at `1440×900` & `390×844`), save verified state in `agentmemory`, and PAUSE for user confirmation

**Checkpoint (Hito 3)**: Verificación óptica real y Lector/Clonador seguro completos; listo para commit `feat(hito-3): ...`.

---

## Phase 6: User Story 4 — Modo Lote (Batch CSV→ZIP), Imprenta PDF Vectorial, PWA y GitHub Pages (Priority: P4 — Hito 4)

**Goal**: Completar la suite profesional con Modo Lote (CSV/Lista → ZIP en Worker con defensa CSV Injection/Path Traversal), exportación PDF vectorial real en milímetros (`jsPDF` + `svg2pdf.js` en 3 modos), Web Share API, atajos globales, PWA offline instalable con iconos locales y GitHub Actions deploy a `https://sebasrs79.github.io/generadorqr/`.

**Independent Test**: Generar un lote de 5+ QRs desde CSV (incluyendo vector de inyección de nombre) descargando `.zip` no vacío, generar PDFs vectoriales no vacíos en los 3 modos, verificar Service Worker + Manifest PWA + metadatos OG absolutos + `.github/workflows/deploy.yml`, con 0 errores de consola y 0 scroll horizontal.

- [ ] T041 [P] [US4] Implement Batch Web Worker (`PARSE_INPUT` RFC-4180 CSV & line-list parser with CSV Formula Injection detection `= + - @ \t \r`, `BUILD_ZIP` using `JSZip` with real progress updates, manifest CSV neutralization, transferable `ArrayBuffer` output, and `CANCEL` support) per `contracts/workers-protocol.md` in `src/workers/batch.worker.ts` (depends on T009)
- [ ] T042 [US4] Extend `src/services/exporter.ts` with real vector PDF export via `jspdf` + `svg2pdf.js` (`exportPdfIndividual` exact mm dimensions `20..200mm`, `exportPdfPoster` printable A5/A4 with title + vector QR + human-readable payload summary, `exportPdfStickers` A4 grid `cols×rows` with dashed cut guides) and `shareQrImage` using Web Share API (`navigator.share`)
- [ ] T043 [US4] Create **Modo Lote (Batch)** workspace UI (CSV file upload + multiline textarea input, content column & filename column selectors, formula-injection warning banner, sanitized preview table with deterministic deduplication, output format/resolution selector, active-style inheritance, live progress bar with cancel button, and `.zip` download trigger) in `src/components/batch/BatchWorkspace.tsx` (depends on T027, T041)
- [ ] T044 [US4] Extend `src/components/preview/ExportPanel.tsx` with Vector PDF studio modal/section (3 selectable modes: Individual mm, Cartel A5/A4, Planilla Stickers A4 with cut guides toggle) and Web Share API button when supported
- [ ] T045 [US4] Wire `BatchWorkspace` tab and complete global keyboard shortcuts (`Ctrl+S` download, `Ctrl+C` copy image when no text selection is active, `Ctrl+Z` undo, `Ctrl+Y` redo) in `src/App.tsx`
- [ ] T046 [P] [US4] Generate local PWA PNG icons (`public/pwa-192x192.png` and `public/pwa-512x512.png` derived from `public/generadorqr.png`) and configure `VitePWA` (`registerType: 'autoUpdate'`, full offline Workbox precache `**/*.{js,css,html,ico,png,svg,webp}`, Spanish manifest metadata, `theme_color: '#090d16'`, `background_color: '#090d16'`) in `vite.config.ts`
- [ ] T047 [P] [US4] Create GitHub Pages automated deployment workflow building and publishing `dist/` on push to `main` (`actions/checkout`, `actions/setup-node`, `npm ci`, `npx tsc --noEmit`, `npm run build`, `actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages`) in `.github/workflows/deploy.yml`

### Hito 4 Verification Gate (Mandatory before Final Polish)

- [ ] T048 [US4] Execute Hito 4 Build Gate (`npx tsc --noEmit`, `npm run build`), run MCP `playwright` + `chrome-devtools` production audit against `npm run preview` (Batch 5+ QRs -> non-empty `.zip` with sanitized names, non-empty vector PDFs across all 3 modes, PWA manifest & Service Worker active, absolute OG tags to `https://sebasrs79.github.io/generadorqr/`, 0 console errors, 0 failed requests, 0 horizontal scroll at `1440×900` & `390×844`), save verified state in `agentmemory`, and PAUSE for user confirmation

**Checkpoint (Hito 4)**: Suite completa de producción lista para commit `feat(hito-4): ...`.

---

## Phase 7: Polish & Cross-Cutting Final Readiness

**Purpose**: Revisión final transversal tras aprobación de los 4 hitos (sin modificar arquitectura ni añadir dependencias).

- [ ] T049 [P] Audit final accessibility & HMI ergonomics across Dark and Light themes (contrast `>= 4.5:1`, keyboard focus-visible rings, ARIA labels, `>= 48px` touch targets, `prefers-reduced-motion`) across `src/components/`
- [ ] T050 [P] Audit bundle output in `dist/` confirming zero external CDN URLs, zero `document.write()`, valid relative asset paths (`base: './'`), and intact `© 2026 Sebastian Raul Saldias` attribution
- [ ] T051 Run full `specs/001-v3-modular-suite/quickstart.md` verification pass and save final release summary in `agentmemory`

---

## Dependencies & Execution Order

### Phase & Milestone Dependencies

- **Phase 1 (Setup)** → **Phase 2 (Foundational)** → **Phase 3 (Hito 1 / US1 🎯 MVP)** → *(Pausa + Aprobación)* → **Phase 4 (Hito 2 / US2)** → *(Pausa + Aprobación)* → **Phase 5 (Hito 3 / US3)** → *(Pausa + Aprobación)* → **Phase 6 (Hito 4 / US4)** → *(Pausa + Aprobación)* → **Phase 7 (Polish)**.
- En estricto cumplimiento de `WORKFLOW.md` y `.specify/memory/constitution.md` Principio V, las fases de historia (Hitos 1 a 4) se ejecutan **secuencialmente** con compuerta obligatoria y aprobación explícita del usuario entre cada hito.

### Parallel Opportunities Within Each Phase

- **Phase 1**: `T002`, `T003`, `T004`, `T005` pueden ejecutarse en paralelo tras `T001`.
- **Phase 2**: `T008` y `T009` pueden ejecutarse en paralelo tras `T007`.
- **Phase 3 (Hito 1)**: `T011`, `T012`, `T013`, `T015` en paralelo (lógica pura y storage); luego `T018`, `T019`, `T020` en paralelo (componentes UI).
- **Phase 4 (Hito 2)**: `T029`, `T030`, `T031`, `T032` en paralelo tras `T026`–`T028`.
- **Phase 5 (Hito 3)**: `T035` y `T036` en paralelo antes de `T037`–`T039`.
- **Phase 6 (Hito 4)**: `T041`, `T046`, `T047` en paralelo.

## Parallel Example: Hito 1 (User Story 1)

```text
# Parallel core pure modules:
T011 [P] [US1] src/core/cbuValidator.ts
T012 [P] [US1] src/core/standards.ts
T013 [P] [US1] src/core/payloadBuilder.ts
T015 [P] [US1] src/services/storage.ts

# Parallel HMI & payload form slices:
T018 [P] [US1] src/components/layout/*
T019 [P] [US1] src/components/payloads/{PayloadTabs,UrlForm,WifiForm,WhatsAppForm,VCardForm}.tsx
T020 [P] [US1] src/components/payloads/{BankForm,CalendarForm,GeoForm,CommsForm}.tsx
```

## Implementation Strategy

- **MVP First (Hito 1 / US1):** Completa Phases 1–3 (`T001`–`T025`), entrega una aplicación completamente funcional que reemplaza el v2 y corrige los 7 bugs legados, supera Build Gate + MCP Browser Gate y solicita confirmación del usuario.
- **Incremental Delivery (Hitos 2–4):** Cada hito añade capacidades independientes (`T026`–`T034`, `T035`–`T040`, `T041`–`T048`) con compuerta de verificación real en navegador y commit atómico (`feat(hito-N): ...`) antes de avanzar.
