# Implementation Plan: Generador de Códigos QR Pro (v3 Modular Suite)

**Branch**: `feat/v3-modular-suite` | **Date**: 2026-12-08 | **Spec**: [spec.md](file:///Z:/Proyectos%20PROG/Generador-QR/specs/001-v3-modular-suite/spec.md)

**Input**: Feature specification from `specs/001-v3-modular-suite/spec.md`, `PROJECT_SPEC.md`, `WORKFLOW.md` and `.specify/memory/constitution.md` v2.0.0.

## Summary

Migrar *in-place* el generador legado `index.html` (v2 monolítico) hacia una suite modular **100% Client-Side, Offline-First (PWA)** con Vite, React, TypeScript (`strict: true`), Tailwind CSS y Zustand (con historial Undo/Redo ≥ 30 estados), resolviendo los 7 defectos heredados e incorporando en 4 hitos secuenciales: (1) 8 compiladores de payload validados (incluido validador matemático oficial CBU/CVU y extractor Google Maps), estándares reales ISO/IEC 18004 (Quiet Zone dinámica ≥ 4 módulos), WCAG/ISO 9241-110 (contraste ≥ 4.5:1 + alerta de polaridad invertida), persistencia IndexedDB (`idb-keyval`) y puente `window.QRToolEngine` v3; (2) Estudio Visual Pro con colores independientes por capa, fondo transparente real, Marcos CTA vectoriales, motor de logo con galería local de 10 iconos SVG y 10 presets + presets propios; (3) Verificador óptico real en Web Worker (`jsQR` + Test de Estrés) y Lector/Inspector/Clonador de QR con sanitización AppSec estricta; (4) Modo Lote CSV/Lista a ZIP en Web Worker con defensa contra CSV Injection/Path Traversal, exportación PDF vectorial real en milímetros (`jsPDF` + `svg2pdf.js`), PWA instalable y publicación automatizada en `https://sebasrs79.github.io/generadorqr/`.

## Technical Context

**Language/Version**: TypeScript 5.x (`strict: true`, `noUncheckedIndexedAccess: true`, `exactOptionalPropertyTypes: false`), React 18/19, Vite 6.x, Tailwind CSS 3/4 (PostCSS local).

**Primary Dependencies**: `zustand`, `idb-keyval`, `qr-code-styling`, `jsqr`, `jszip`, `jspdf`, `svg2pdf.js`, `lucide-react`, `vite-plugin-pwa`. Cero Next.js, cero CDNs externos en runtime, cero `document.write()`.

**Storage**: IndexedDB local vía `idb-keyval` (`qr-suite-v3-db`: historial con miniaturas `Blob`, almacén de logos `Blob`, presets personalizados y preferencias HMI) + migración *one-shot* no destructiva desde `localStorage['qr_tool_engine_history_v2']`.

**Testing**: Build Gate (`npx tsc --noEmit`, `npm run build`) + verificación E2E y visual real por hito mediante MCP `playwright` y `chrome-devtools` sobre `npm run preview` (0 errores de consola, 0 peticiones fallidas, 0 scroll horizontal en `1440×900` y `390×844`, flujos funcionales reales).

**Target Platform**: Navegadores Evergreen modernos (Chrome, Edge, Firefox, Safari) en desktop y mobile, desplegado como PWA estática en GitHub Pages (`base: './'`, URL `https://sebasrs79.github.io/generadorqr/`).

**Project Type**: Single-Page Web Application (PWA Offline-First, 100% Client-Side).

**Performance Goals**: Preview renderizado en `400 px` con debounce `120 ms` (actualización percibida < 200 ms), 60 fps en animaciones UI (solo `transform`/`opacity`), verificación óptica `jsQR` y empaquetado Batch ZIP fuera del hilo principal mediante Web Workers.

**Constraints**: Cero backend, cero telemetría, cero peticiones a CDNs en runtime, objetivos táctiles ≥ 48×48 px, contraste WCAG ≥ 4.5:1 en modo oscuro HMI (defecto) y modo claro, sanitización defensiva contra XSS/SVG-XSS/CSV Injection/Path Traversal, migración *in-place* preservando `.git/`, `.specify/`, `README.md` y `WORKFLOW.md`.

**Scale/Scope**: 4 hitos incrementales, 3 vistas principales (Editor Studio, Escanear/Clonar QR, Modo Lote), 8 tipos de payload, 10 presets integrados + presets propios, 6 plantillas de Marco CTA, 10 iconos SVG locales, 5 formatos de exportación (PNG, WebP, JPEG, SVG, PDF en 3 modos) y soporte de lotes recomendados hasta 500 QRs.

## Constitution Check

*GATE: Evaluated pre-design and re-verified post-design (Phase 1).*

| Principio Constitucional | Estado Pre-Design | Estado Post-Design | Evidencia de Cumplimiento |
|---|---|---|---|
| **I. 100% Client-Side, Privacidad y PWA Offline-First** | PASS | PASS | Todo cómputo en navegador; `idb-keyval` local; `vite-plugin-pwa` con precache local; `base: './'` + `.github/workflows/deploy.yml` hacia `https://sebasrs79.github.io/generadorqr/`. |
| **II. Stack Estricto y Cero Dependencias Externas** | PASS | PASS | Solo paquetes aprobados en `package.json`; cero Next.js, cero Google Fonts/CDNs, cero `document.write()`, cero mocks productivos. |
| **III. ISO/IEC 18004, WCAG/ISO 9241-110 y HMI ISA-101** | PASS | PASS | Quiet Zone dinámica `Math.ceil((size * 4) / (M + 8))`; ECC `H` bloqueado con logo; alerta explícita de polaridad invertida; contraste ≥ 4.5:1; modo oscuro por defecto + modo claro; targets ≥ 48 px y *thumb-zone* `< 960px`. |
| **IV. Arquitectura Modular, Clean Code e Interoperabilidad** | PASS | PASS | Estructura exacta `src/core/`, `src/workers/`, `src/services/`, `src/store/`, `src/components/`; TS `strict` sin `any` con uniones discriminadas; contrato `window.QRToolEngine` v3 + `tool:qr-import` + `tool:qr-updated` + `URLSearchParams`; atribución `© 2026 Sebastian Raul Saldias`. |
| **V. Verificabilidad Real, Compuertas y `agentmemory`** | PASS | PASS | Ejecución por 4 hitos con pausa obligatoria; `npx tsc --noEmit`, `npm run build`, MCP `playwright` + `chrome-devtools` (`1440×900` y `390×844`) y persistencia en `agentmemory` por hito. |
| **Protección In-Place y Seguridad AppSec** | PASS | PASS | `.gitignore` creado antes de `npm install`; rama `feat/v3-modular-suite` creada desde `main` alineado con `origin/main`; sanitización SVG, Scanner XSS guard y CSV/ZIP hardening diseñados en `src/services/sanitizer.ts`. |

**Resultado de Compuerta:** **PASS (0 violaciones, 0 excepciones justificables requeridas).**

## Design Guidelines Integration (Skills Activadas)

- **`typescript-mastery`**: Uniones discriminadas exhaustivas (`assertNever`) para `PayloadTabId`, `VerifyWorkerRequest`, `BatchWorkerRequest` y `PdfExportMode`; cero `any` ni casts ciegos; *type guards* en todas las fronteras (`bridge.ts`, `storage.ts`, `sanitizer.ts`); uso de `satisfies` en catálogo de 10 presets e iconos.
- **`impeccable-design` & `ui-ux-pro-max`**: Sistema HMI oscuro OLED-safe de bajo deslumbramiento por defecto (`#090d16` / `#111827` / `#1a2234`) + modo claro calibrado (`#f8fafc` / `#ffffff` / `#f1f5f9`); Ley de Fitts (`>= 48px` targets); Ley de Hick (tabs limpias + acordeones modulares); 4 estados en cada componente (default, hover/focus-visible, loading, empty state); cero emojis como iconos (100% `lucide-react`); cero fuentes remotas CDN (pilas tipográficas locales sans + mono `tabular-nums`).
- **`taste-design-refinement`**: Erradicación de *AI slop* (sin degradados decorativos púrpura ni `shadow-2xl` genéricas); bordes nítidos de `1px`, jerarquía tonal controlada, separación clara entre columna de configuración y visor óptico *sticky*.
- **`craft-interactions`**: Prohibido `transition-all`; únicamente transiciones explícitas GPU-composited (`transform`, `opacity`) con `active:scale-[0.97]` y soporte completo de `prefers-reduced-motion: reduce`.
- **`cybersecurity-expert`**: Defensa OWASP client-side en `src/services/sanitizer.ts`: cero `dangerouslySetInnerHTML`/`innerHTML`, allowlist de esquemas URI en Scanner/Clonador con alerta explícita ante `javascript:`/`data:`/`vbscript:`, sanitización DOMParser para SVGs de logo, neutralización de CSV Formula Injection (`=`, `+`, `-`, `@`, `\t`, `\r`) y prevención de Path Traversal / Zip Slip en nombres del ZIP.

## Project Structure

### Documentation (this feature)

```text
specs/001-v3-modular-suite/
├── plan.md                        # Este documento
├── research.md                    # Decisiones técnicas, algoritmos, UI/HMI y AppSec
├── data-model.md                  # Entidades TS, validaciones, IndexedDB y Undo/Redo
├── quickstart.md                  # Guía ejecutable de compuertas y E2E por hito
├── checklists/
│   └── requirements.md            # Checklist de calidad de especificación (16/16 PASS)
├── contracts/
│   ├── bridge-v3.md               # Contrato window.QRToolEngine v3 + eventos + URL params
│   ├── workers-protocol.md        # Contratos tipados verify.worker.ts y batch.worker.ts
│   └── export-and-storage.md      # Contratos SVG/Raster/PDF, IndexedDB, JSON y sanitizer
└── tasks.md                       # Desglose ejecutable por hitos (/speckit-tasks)
```

### Source Code (repository root)

```text
Z:\Proyectos PROG\Generador-QR\
├── .github/
│   └── workflows/
│       └── deploy.yml             # Despliegue automatizado a GitHub Pages (Hito 4)
├── public/
│   ├── generadorqr.png            # Icono / OG image base
│   ├── pwa-192x192.png            # Icono PWA local 192x192 (Hito 4)
│   └── pwa-512x512.png            # Icono PWA local 512x512 (Hito 4)
├── index.html                     # Entrada Vite + OG/Twitter absolutos hacia /generadorqr/
├── package.json                   # Stack estricto npm (sin Next.js ni CDNs)
├── tsconfig.json                  # TypeScript strict: true
├── vite.config.ts                 # base: './' + React + VitePWA
├── tailwind.config.ts             # Tokens HMI dark/light + utilidades >= 48px
├── postcss.config.js
└── src/
    ├── main.tsx                   # Montaje React + registro bridge v3 + URL params
    ├── App.tsx                    # Orquestador de vistas (Editor / Escáner / Lote) + atajos
    ├── index.css                  # Tokens CSS HMI dark/light, checkerboard alfa, reduced-motion
    ├── core/
    │   ├── types.ts               # Tipos y uniones discriminadas compartidas
    │   ├── qrEngine.ts            # Wrapper qr-code-styling + Quiet Zone ISO dinámica real
    │   ├── frameComposer.ts       # Compositor SVG/Canvas Marcos CTA + canal alfa + logo crop
    │   ├── standards.ts           # Luminancia WCAG, polaridad, versión QR, distancia escaneo
    │   ├── cbuValidator.ts        # Validador matemático oficial CBU/CVU (22 dígitos, 2 bloques)
    │   ├── payloadBuilder.ts      # Compiladores tipados 8 tipos QR + extractor Google Maps
    │   ├── bridge.ts              # window.QRToolEngine v3 + tool:qr-import/updated + URL params
    │   └── presets.ts             # 10 presets profesionales + galería local de 10 iconos SVG
    ├── workers/
    │   ├── verify.worker.ts       # Decodificación real jsQR + Test de Estrés (blur+contraste)
    │   └── batch.worker.ts        # Parser RFC-4180 seguro + saneamiento + empaquetado JSZip
    ├── services/
    │   ├── sanitizer.ts           # Sanitización SVG, Scanner URI guard y CSV/filename hardening
    │   ├── storage.ts             # IndexedDB (idb-keyval): historial, logos Blob, presets, JSON
    │   ├── exporter.ts            # PNG/WebP/JPEG/SVG/PDF vectorial (mm, A5/A4, stickers A4) + Share
    │   └── scanner.ts             # Lector QR (archivo, Ctrl+V, getUserMedia) + parseo a editor
    ├── store/
    │   └── useQRStore.ts          # Estado único Zustand + Undo/Redo (>= 30 estados) + toast/tema
    └── components/
        ├── layout/                # HeaderHMI, ViewTabs, ThemeToggle, MobileThumbBar, Toast, Footer
        ├── payloads/              # PayloadTabs + 8 formularios validados (Url, Wifi, Wa, VCard, Bank, Cal, Geo, Comms)
        ├── studio/                # StudioPanel: DotsGradient, CornersBackground, CtaFrameEditor, LogoEngine, PresetsBar
        ├── preview/               # LivePreview (checkerboard), DiagnosticsPanel, OpticalVerifierBadge, ExportPanel
        ├── batch/                 # BatchWorkspace (CSV/Lista, mapeo columnas, progreso, descarga ZIP)
        ├── scanner/               # ScannerWorkspace (Archivo, Ctrl+V, Cámara, Inspector seguro, Clonar)
        └── history/               # HistoryPanel (IndexedDB miniaturas, Restaurar, Export/Import JSON)
```

**Structure Decision**: Se adopta exactamente la arquitectura modular de proyecto único definida en `PROJECT_SPEC.md`, añadiendo únicamente `src/core/types.ts` (tipos compartidos para evitar dependencias circulares en TS estricto) y `src/services/sanitizer.ts` (centralización de controles AppSec contra XSS, SVG-XSS, CSV Injection y Path Traversal).

## Milestone Execution Architecture

1. **Hito 1 (US1 — MVP):** Configuración *in-place* Vite + React + TS `strict` + Tailwind + Zustand Undo/Redo; `standards.ts`, `cbuValidator.ts`, `payloadBuilder.ts`, `qrEngine.ts` (preview `400px` debounced `120ms`), `storage.ts` (IndexedDB + JSON import/export), `bridge.ts` (`window.QRToolEngine` v3 + URL params), layout HMI Dark/Light + 8 formularios + visor + diagnóstico ISO/WCAG/polaridad/distancia + historial + exportación base PNG/WebP/JPEG/SVG.
2. **Hito 2 (US2):** `frameComposer.ts`, `presets.ts` (10 presets + 10 iconos SVG locales), `sanitizer.ts` (SVG logo sanitizer), colores independientes de esquinas, fondo transparente con grilla de ajedrez, Marcos CTA vectoriales integrados en preview y exportación, motor de logo con recorte/halo/ECC H forzado y guardado de presets propios en IndexedDB.
3. **Hito 3 (US3):** `verify.worker.ts` (`jsQR` + Test de Estrés), `scanner.ts` + reglas AppSec de `sanitizer.ts`, semáforo óptico real en panel de diagnóstico y vista completa **Escanear / Clonar QR** (archivo, `Ctrl+V`, cámara `getUserMedia`, alerta de esquemas peligrosos, botón "Importar al Editor").
4. **Hito 4 (US4):** `batch.worker.ts` + `BatchWorkspace` (CSV/lista, anti-CSV Injection/Path Traversal, progreso, cancelación, ZIP), exportación PDF vectorial real (`jsPDF` + `svg2pdf.js` en 3 modos), Web Share API, atajos globales (`Ctrl+S`, `Ctrl+C`, `Ctrl+Z`, `Ctrl+Y`), PWA (`vite-plugin-pwa`, iconos locales `192×192` y `512×512`, OG/Twitter absolutos) y `.github/workflows/deploy.yml`.

## Complexity Tracking

Ninguna violación constitucional detectada; tabla vacía intencionalmente.
