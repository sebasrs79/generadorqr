# Generador de Códigos QR Pro (v3.0 Modular Suite)

Suite profesional **100% Client-Side, modular y Offline-First (PWA)** para diseñar, verificar ópticamente, escanear, clonar y exportar códigos QR vectoriales y listos para imprenta — **sin backend, sin telemetría, sin CDNs externos y sin límites de uso**.

- **Aplicación en producción (GitHub Pages):** https://sebasrs79.github.io/generadorqr/
- **Repositorio oficial:** https://github.com/sebasrs79/generadorqr
- **Autoría:** `© 2026 Sebastian Raul Saldias. Todos los derechos reservados.`

---

## Resumen Ejecutivo y Estándares Normativos

Generador QR Pro v3.0 fue concebido con arquitectura de grado industrial y privacidad por diseño: todo el procesamiento (generación de matrices, validación matemática, decodificación óptica, sanitización de archivos, empaquetado ZIP y renderizado PDF vectorial) ocurre exclusivamente en el navegador del usuario.

| Estándar / Principio | Implementación en v3.0 |
|---|---|
| **ISO/IEC 18004 (Simbología QR)** | Quiet Zone dinámica real **≥ 4 módulos** calculada según versión de matriz (`M = 17 + 4V`, `marginPx = Math.ceil((size * 4) / (M + 8))`), nivel ECC `H` (30%) forzado y bloqueado con logo activo, y alerta explícita de **polaridad invertida** (`luminance(bg) <= luminance(fg)`). |
| **WCAG 2.1 / ISO 9241-110** | Evaluación de contraste de luminancia relativa en tiempo real (**≥ 4.5:1**, peor caso entre degradados y esquinas), calculadora de distancia física mínima de escaneo (regla 10:1 ajustada por densidad para `30 cm`, `1 m` y `3 m`) y navegación accesible por teclado. |
| **Ergonomía HMI ISA-101** | Modo oscuro HMI de bajo deslumbramiento por defecto + conmutación completa a modo claro, objetivos táctiles **≥ 48×48 px**, barra ergonómica móvil (*thumb-zone* `< 960px`) y 0 scroll horizontal en escritorio y móvil. |
| **Privacidad & AppSec (ISO/IEC 27001)** | Cero backend, cero telemetría, cero dependencias externas en runtime (`0 CDNs`, `0 document.write()`), sanitización SVG vía `DOMParser`, bloqueo de esquemas peligrosos en el Escáner y defensa anti-CSV Injection / Path Traversal en Modo Lote. |
| **PWA Offline-First** | Instalable en escritorio y móvil (`vite-plugin-pwa` + Workbox precache + iconos locales `192×192` y `512×512`), 100% operativa sin conexión a internet tras la primera visita. |

---

## Catálogo Completo de Funciones v3.0

### 1. Editor Studio — 8 Tipos de Contenido Validados
1. **URL / Texto Libre:** Atajos rápidos y medidor en tiempo real de caracteres, bytes UTF-8 y saturación de matriz.
2. **Wi-Fi:** Soporte para `WPA`, `WPA2`, `WPA3-SAE`, `WEP` y redes abiertas, indicador de red oculta (*Hidden SSID*) y escape conforme a norma Wi-Fi QR.
3. **WhatsApp:** Selector buscable de prefijo internacional (E.164), validación de número y mensaje precargado codificado.
4. **vCard 3.0:** Tarjeta de contacto completa (nombre, apellido, empresa, cargo, móvil, correo, dirección y sitio web).
5. **Bancos Argentina (CBU / CVU):** **Validador matemático oficial BCRA** de 22 dígitos (verificación exacta de Bloque 1 con pesos `[7,1,3,9,7,1,3]` y Bloque 2 con pesos `[3,9,7,1,3,9,7,1,3,9,7,1,3]`), Alias, Titular, CUIT/CUIL/DNI, Entidad y Link de Pago.
6. **Calendario (`BEGIN:VEVENT`):** Título, lugar, fecha/hora de inicio y fin con validación cronológica y descripción.
7. **Geolocalización (`geo:`):** Coordenadas latitud/longitud con **extractor automático de URLs de Google Maps** (`@lat,lng`, `?q=lat,lng`, `!3dlat!4dlng`).
8. **Comunicación Rápida:** Generador conmutado para Email (`mailto:`), SMS (`SMSTO:`) y Llamada telefónica (`tel:`).

### 2. Estudio Visual Pro, Canal Alfa, Marcos CTA y Presets
- **Colores independientes por capa:** Puntos de matriz (color sólido, degradado lineal con ángulo `0°–360°` o degradado radial), marco exterior de esquinas y punto interior de esquinas.
- **Fondo transparente real (Canal Alfa):** Grilla ajedrezada en el visor, transparencia preservada en PNG/WebP/SVG, aviso de contraste dependiente de soporte destino y respaldo blanco automático al exportar JPEG.
- **Marcos CTA vectoriales nativos:** 6 plantillas (*Sin marco*, *ESCANÉAME*, *WI-FI GRATIS*, *VER MENÚ*, *PAGAR AQUÍ*, *AGENDAR*) con texto editable (hasta 32 caracteres), color de marco, color de texto y radio de borde integrados vectorialmente en preview, SVG, raster y PDF.
- **Motor de Logo Pro:** Carga *drag & drop* (PNG, JPG, WebP y SVG saneado, máx. 5 MB), recorte (*Cuadrado*, *Redondeado*, *Circular*), tamaño (`15%–40%`), halo (`0–16 px`), bloqueo automático de **ECC Nivel H (30%)** y **galería local de 10 iconos SVG** (*Wi-Fi, WhatsApp, Banco, Ubicación, Calendario, Instagram, YouTube, LinkedIn, Web, Teléfono*) con tintado de color personalizable.
- **Presets:** 10 presets profesionales de 1 clic + guardado, aplicación y eliminación de presets personalizados en IndexedDB.

### 3. Verificador Óptico Real (`jsQR` Worker) y Lector / Clonador Seguro
- **Auto-verificación óptica real (`verify.worker.ts`):** Tras cada actualización debounced (`400 px / 120 ms`), un Web Worker dedicado decodifica el lienzo con `jsQR` y verifica coincidencia exacta contra el payload, mostrando semáforo real (*✓ Decodificado y verificado* / *✗ Fallo de lectura óptica*).
- **Test de Estrés:** Aplica desenfoque gaussiano 3×3 y compresión de contraste al 55% en segundo plano para probar legibilidad bajo condiciones adversas de foco e iluminación.
- **Escanear / Clonar QR:** Decodifica desde archivo de imagen, portapapeles (`Ctrl+V`) o cámara web (`getUserMedia`), muestra el contenido crudo escapado en texto plano (cero `dangerouslySetInnerHTML`), bloquea y advierte esquemas peligrosos (`javascript:`, `data:`, `vbscript:`, `file:`, `blob:`) y permite **Importar al Editor** con un clic.

### 4. Modo Lote (Batch CSV → ZIP) e Imprenta PDF Vectorial
- **Modo Lote (`batch.worker.ts`):** Importación de `.csv` (parser RFC-4180) o lista línea por línea, mapeo de columna de contenido y nombre de archivo, herencia del estilo visual activo, barra de progreso con cancelación y descarga `.zip` (`JSZip`). Incluye protección **anti-CSV Injection** (`=`, `+`, `-`, `@`, `\t`, `\r` detectados y neutralizados en `resumen-lote.csv`) y saneamiento estricto de nombres de archivo contra *Path Traversal* y nombres reservados de sistema.
- **Imprenta PDF Vectorial (`jsPDF` + `svg2pdf.js`):**
  1. **Individual (mm):** QR vectorial con ancho exacto en milímetros (`20–200 mm`) y margen configurable.
  2. **Cartel A5 / A4:** Hoja imprimible con encabezado, QR vectorial centrado y resumen legible de datos debajo (ideal para Wi-Fi o Alias/CBU).
  3. **Planilla de Stickers A4:** Grilla configurable (`2–6 cols × 2–8 filas`) con líneas guía de corte punteadas vectoriales.
- **Exportación adicional y productividad:** PNG / WebP / JPEG (`512`, `1024`, `2048`, `4096 px`), SVG vectorial autocontenido, **Web Share API** (`navigator.share`), **Historial persistente en IndexedDB** (`idb-keyval`) con miniaturas y exportar/importar `.json`, **Undo / Redo** (hasta 40 estados) y atajos globales (`Ctrl+S`, `Ctrl+C`, `Ctrl+Z`, `Ctrl+Y`).

---

## Stack Tecnológico y Estructura Modular

**Stack estricto:** Vite 6 • React 18 • TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`) • Tailwind CSS • Zustand • IndexedDB (`idb-keyval`) • Web Workers • `qr-code-styling` • `jsqr` • `jszip` • `jspdf` • `svg2pdf.js` • `lucide-react` • `vite-plugin-pwa`.

```text
src/
├── core/
│   ├── types.ts              # Tipos estrictos y uniones discriminadas compartidas
│   ├── qrEngine.ts           # Wrapper qr-code-styling + Quiet Zone ISO dinámica real
│   ├── frameComposer.ts      # Compositor SVG/Canvas Marcos CTA + canal alfa + logo crop
│   ├── standards.ts          # Luminancia WCAG, polaridad invertida, versión QR, distancia 10:1
│   ├── cbuValidator.ts       # Validador matemático oficial BCRA CBU/CVU (22 dígitos)
│   ├── payloadBuilder.ts     # Compiladores tipados de los 8 tipos QR + extractor Google Maps
│   ├── bridge.ts             # API global window.QRToolEngine v3 + eventos + URL query params
│   └── presets.ts            # 10 presets profesionales + galería local de 10 iconos SVG
├── workers/
│   ├── verify.worker.ts      # Auto-decodificación real jsQR + Test de Estrés (blur + contraste)
│   └── batch.worker.ts       # Parser RFC-4180 CSV anti-inyección + empaquetado JSZip
├── services/
│   ├── sanitizer.ts          # Sanitización SVG, AppSec URI guard y hardening CSV/filenames
│   ├── storage.ts            # IndexedDB (historial, miniaturas, logos Blob, presets, JSON)
│   ├── exporter.ts           # PNG/WebP/JPEG/SVG/PDF vectorial (3 modos) + Web Share API
│   └── scanner.ts            # Lector QR (archivo, Ctrl+V, cámara getUserMedia)
├── store/
│   └── useQRStore.ts         # Estado único Zustand + Undo/Redo (40 estados) + tema HMI
├── components/
│   ├── layout/               # HeaderHMI (con ViewTabs), ThemeToggle, MobileThumbBar, ToastHost, FooterHMI
│   ├── payloads/             # PayloadTabs + 8 formularios validados
│   ├── studio/               # PresetsBar, DotsGradient, CornersBackground, CtaFrameEditor, LogoEngine, StudioPanel
│   ├── preview/              # LivePreview, DiagnosticsPanel, OpticalVerifierBadge, ExportPanel
│   ├── scanner/              # ScannerWorkspace (Archivo, Ctrl+V, Cámara, Inspector seguro, Clonar)
│   ├── batch/                # BatchWorkspace (CSV/Lista, mapeo columnas, progreso, ZIP)
│   └── history/              # HistoryPanel (IndexedDB miniaturas, Restaurar, JSON)
├── App.tsx
└── main.tsx
```

---

## Interoperabilidad (`window.QRToolEngine` v3)

La suite expone el motor global `window.QRToolEngine` (`version: "3.0.0"`) para integrarse con herramientas externas del ecosistema:

### Métodos Públicos
- `window.QRToolEngine.getState()` — Devuelve copia serializable del `QRProjectState` activo.
- `window.QRToolEngine.loadState(stateObj)` — Valida, normaliza (compatible con snapshots v2 y v3) y aplica un estado completo atómicamente.
- `window.QRToolEngine.importLogo(blobOrDataUrl, fileName?)` — Valida/sanea un logo (PNG/JPG/WebP/SVG), lo guarda en IndexedDB y fuerza ECC `H`.
- `window.QRToolEngine.removeLogo()` — Elimina el logo activo y desbloquea el selector ECC.
- `window.QRToolEngine.exportVectorSVG()` — Devuelve `Promise<string>` con el SVG vectorial compuesto (marco CTA + logo embebido, sin enlaces externos).
- `window.QRToolEngine.exportRasterBlob(resolution?, format?)` — Devuelve `Promise<Blob>` (`512|1024|2048|4096`, `'png'|'webp'|'jpeg'`).
- `window.QRToolEngine.applyPreset(presetId)` — Aplica cualquier preset integrado o personalizado por ID.

### Eventos Personalizados del Bus (`window`)
```js
// Escuchar cambios de estado y diagnóstico en tiempo real
window.addEventListener('tool:qr-updated', (e) => {
  console.log(e.detail.version, e.detail.state, e.detail.diagnostic);
});

// Inyectar datos, estado, preset o logo desde otra herramienta
window.dispatchEvent(
  new CustomEvent('tool:qr-import', {
    detail: {
      tab: 'url',
      data: 'https://sebasrs79.github.io/generadorqr/',
      preset: 'corporativo-indigo',
    },
  }),
);
```

### Inicialización por Parámetros de URL
| Parámetro | Ejemplo | Efecto |
|---|---|---|
| `?tab=` | `?tab=wifi` | Selecciona pestaña (`url`, `wifi`, `whatsapp`, `vcard`, `bank`, `calendar`, `geo`, `comms`) |
| `?data=` / `?url=` | `?url=https://ejemplo.com` | Precarga contenido URL/Texto |
| `?ssid=&pass=&enc=&hidden=` | `?tab=wifi&ssid=Oficina&enc=SAE` | Precarga formulario Wi-Fi |
| `?wa=&msg=` | `?wa=5491123456789&msg=Hola` | Precarga WhatsApp |
| `?cbu=&alias=&titular=` | `?alias=MI.ALIAS.AR` | Precarga Bancos Argentina |
| `?lat=&lng=` | `?lat=-34.6037&lng=-58.3816` | Precarga Geolocalización |
| `?preset=` | `?preset=comercio-pago` | Aplica un preset de diseño |
| `?frame=&label=` | `?frame=scan-me&label=VER` | Activa un Marco CTA vectorial |
| `?theme=` | `?theme=light` | Define tema inicial (`dark` \| `light`) |

---

## Desarrollo Local y Compuertas de Calidad

Requiere **Node.js 20+** y **npm**.

```bash
# 1. Instalar dependencias
npm install

# 2. Servidor de desarrollo con HMR
npm run dev

# 3. Compuerta estricta de tipos (0 errores)
npx tsc --noEmit

# 4. Build de producción (Vite + Web Workers + PWA Workbox)
npm run build

# 5. Previsualización local del build de producción
npm run preview
```

---

## Despliegue Automatizado en GitHub Pages

El repositorio incluye el flujo [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) que, ante cada `push` a `main` (o ejecución manual `workflow_dispatch`), instala dependencias (`npm ci`), valida `npx tsc --noEmit`, compila `npm run build` con `base: './'` y publica `dist/` en **GitHub Pages** (`https://sebasrs79.github.io/generadorqr/`).

> **Configuración única en GitHub:** En *Settings → Pages → Build and deployment*, selecciona **Source: GitHub Actions**.

---

`© 2026 Sebastian Raul Saldias. Todos los derechos reservados.`
