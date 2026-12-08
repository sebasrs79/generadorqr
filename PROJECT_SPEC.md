# PROJECT_SPEC.md — Generador de Códigos QR Pro (v3 Modular Suite)

## 1. Visión y Contexto
Evolucionar el proyecto legado `Generador-QR/index.html` (v2 monolítico) hacia una suite profesional **100% Client-Side, modular, Offline-First (PWA) y desplegable en GitHub Pages**, sin backend, sin telemetría y sin límites de uso.

- **Autor y Copyright:** `© 2026 Sebastian Raul Saldias. Todos los derechos reservados.`
- **URL objetivo de publicación:** `https://sebasrs79.github.io/generadorqr/`
- **Estándares técnicos:** ISO/IEC 18004 (simbología QR), ISO 9241-110 / WCAG 2.1 (contraste ≥ 4.5:1), ISA-101 (ergonomía HMI, objetivos táctiles ≥ 48x48 px), ISO/IEC 27001 (procesamiento estrictamente local).

## 2. Bugs del Legado (`index.html` v2) que DEBEN Quedar Corregidos
1. **Desincronización del historial:** Al restaurar un QR del historial, la pestaña activa, todos los inputs del formulario, el modo de color (sólido/degradado), las esquinas, el marco CTA y el logo deben sincronizarse automáticamente desde un store único.
2. **Límite de 5 MB en `localStorage`:** Migrar historial, logos (`Blob`) y presets personalizados a **IndexedDB** (`idb-keyval`).
3. **Cálculo incorrecto de Quiet Zone:** Reemplazar el `3.5%` fijo por el cálculo real de **≥ 4 módulos ISO/IEC 18004**:
   - Según la densidad/versión del QR ($M = 17 + 4V$ módulos por lado), aplicar `marginPx = Math.ceil((size * 4) / (M + 8))`.
4. **Falso positivo en polaridad invertida:** Evaluar contraste WCAG (`≥ 4.5:1`) **y además** verificar `luminance(bg) > luminance(foreground)`. Si el fondo es más oscuro que los puntos, mostrar advertencia explícita de *Polaridad Invertida*.
5. **Render sin debounce a 1024px en cada tecla:** Renderizar la vista previa en `400px` con *debounce* de `120ms`. Reservar `512/1024/2048/4096px` solo al exportar.
6. **CDNs y `document.write()`:** Eliminar por completo. Todas las librerías se empaquetan localmente vía npm.
7. **Open Graph relativo:** Configurar `og:image`, `og:url` y Twitter Cards con URLs absolutas válidas para WhatsApp, X y LinkedIn.

## 3. Stack Tecnológico y Estructura Modular
- **Framework y Build:** Vite + React 18/19 + TypeScript (`strict`) + Tailwind CSS + Zustand.
- **Dependencias npm:**
  - `qr-code-styling` (última versión estable)
  - `jsqr` (decodificador óptico real)
  - `jszip` (exportación masiva por lotes)
  - `jspdf` + `svg2pdf.js` (exportación PDF vectorial real en mm)
  - `idb-keyval` (persistencia IndexedDB)
  - `lucide-react` (iconografía consistente)
  - `vite-plugin-pwa` (Service Worker + Manifest instalable offline)
- **Configuración Vite:** `base: './'` para portabilidad total en GitHub Pages + script opcional de singlefile si se requiere.

### Estructura de Carpetas Obligatoria
src/
├── core/
│   ├── qrEngine.ts          # Wrapper qr-code-styling + cálculo Quiet Zone ISO real
│   ├── frameComposer.ts     # Compositor SVG/Canvas para Marcos CTA + canal alfa
│   ├── standards.ts         # Luminancia WCAG, polaridad, versión QR, distancia de escaneo
│   ├── cbuValidator.ts      # Validador matemático oficial CBU/CVU (22 dígitos, 2 verificadores)
│   ├── payloadBuilder.ts    # Compiladores tipados de los 8 tipos de QR
│   ├── bridge.ts            # API global window.QRToolEngine v3 + URL query params
│   └── presets.ts           # 10 presets pro + galería embebida de iconos SVG
├── workers/
│   ├── verify.worker.ts     # Auto-decodificación real con jsQR + Test de Estrés
│   └── batch.worker.ts      # Generación masiva CSV/Lista -> ZIP sin bloquear UI
├── services/
│   ├── storage.ts           # IndexedDB (historial con miniaturas, logos Blob, presets, JSON)
│   ├── exporter.ts          # PNG/WebP/JPEG/SVG/PDF vectorial (mm, Cartel A5/A4, Stickers A4)
│   └── scanner.ts           # Lector QR desde archivo, Ctrl+V y cámara (getUserMedia)
├── store/
│   └── useQRStore.ts        # Estado único Zustand + Undo/Redo (mínimo 30 estados)
├── components/
│   ├── layout/              # Header HMI, ThemeToggle (Dark/Light), MobileThumbBar, Toast
│   ├── payloads/            # Formularios validados por cada tipo de contenido
│   ├── studio/              # Puntos, Degradados, Esquinas, Fondo Alfa, Marcos CTA, Logo, Presets
│   ├── preview/             # Visor con grilla alfa, Diagnóstico ISO + Semáforo jsQR + Export
│   ├── batch/               # Interfaz Modo Lote (CSV/Lista -> ZIP)
│   ├── scanner/             # Interfaz Lector / Inspector / Clonador de QR
│   └── history/             # Historial IndexedDB + Importar/Exportar JSON
├── App.tsx
└── main.tsx

## 4. Especificación de Algoritmos Críticos
- **Validador CBU/CVU Argentino (`cbuValidator.ts`):**
  - Debe tener exactamente 22 dígitos numéricos.
  - Bloque 1 (posiciones 0..6, verificador en 7): pesos `[7, 1, 3, 9, 7, 1, 3]`, `digito = (10 - (suma % 10)) % 10`.
  - Bloque 2 (posiciones 8..20, verificador en 21): pesos `[3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3]`, `digito = (10 - (suma % 10)) % 10`.
  - Informar visualmente si el CBU/CVU es válido o tiene error de dígito verificador.
- **Extractor Google Maps (`payloadBuilder.ts`):**
  - Al pegar un enlace de Google Maps con `@lat,lng` o `?q=lat,lng`, extraer automáticamente latitud y longitud para generar `geo:lat,lng`.
- **Calculadora de Distancia de Escaneo (`standards.ts`):**
  - Regla óptica 10:1 ajustada por densidad: mostrar tamaño físico mínimo recomendado en cm para escanear a 30 cm, 1 m y 3 m.
- **Bridge `window.QRToolEngine` v3 (`bridge.ts`):**
  - Mantener compatibilidad con eventos `tool:qr-import` y `tool:qr-updated` y métodos `getState()`, `loadState()`, `importLogo()`, `exportVectorSVG()`, `exportRasterBlob()`.
  - Leer parámetros iniciales de URL (`?tab=wifi&ssid=...&preset=...`) al arrancar.

## 5. Plan de Hitos y Criterios de Aceptación

### HITO 1: Base Modular, Store Único, Payloads, Estándares e IndexedDB
- Migrar a Vite + React + TS + Tailwind + Zustand con middleware Undo/Redo (`Ctrl+Z` / `Ctrl+Y`).
- Implementar tema oscuro HMI por defecto + toggle tema claro, objetivos táctiles ≥ 48px y barra flotante móvil (< 960px).
- Implementar los 8 tipos de payloads validados:
  1. URL / Texto (con atajos y medidor de bytes/saturación)
  2. Wi-Fi (WPA/WPA2/WPA3-SAE, oculta, escape ISO)
  3. WhatsApp (selector de código país con búsqueda + mensaje)
  4. vCard 3.0 (nombre, empresa, cargo, móvil, email, dirección, web)
  5. Bancos Argentina (validador real CBU/CVU, Alias, Titular, CUIT, Entidad, Link de Pago)
  6. Calendario (`BEGIN:VEVENT` con título, lugar, inicio, fin)
  7. Geolocalización (`geo:` + extractor automático de URL de Google Maps)
  8. Comunicación rápida (Email `mailto:`, SMS `SMSTO:`, Llamada `tel:`)
- Implementar Quiet Zone dinámica real (≥ 4 módulos), ratio WCAG, alerta de polaridad invertida y calculadora de distancia.
- Implementar historial en IndexedDB con miniaturas + exportar/importar configuración `.json`.
- Implementar `window.QRToolEngine` v3.
- **Criterio MCP:** Al guardar un QR de Wi-Fi y otro de CBU en IndexedDB y restaurar el primero, la pestaña cambia a Wi-Fi y todos los inputs se completan exactamente.

### HITO 2: Estudio Visual Pro, Marcos CTA, Iconos SVG y Presets
- Colores independientes para: puntos de matriz (sólido, degradado lineal con ángulo, radial), marco exterior de esquinas y punto interior de esquinas.
- Opción de **fondo transparente real** (canal alfa) con tablero de ajedrez en el visor.
- **Marcos CTA vectoriales** integrados en preview y exportación ("Sin marco", "ESCANÉAME", "WI-FI GRATIS", "VER MENÚ", "PAGAR AQUÍ", "AGENDAR") con texto editable, color de marco, color de texto y radio de borde.
- Motor de Logo Pro: drag & drop, recorte (cuadrado, redondeado, circular), tamaño y halo configurables, bloqueo automático de ECC Nivel H, y **galería de iconos SVG locales** (Wi-Fi, WhatsApp, Banco, Ubicación, Calendario, Instagram, YouTube, LinkedIn, Web, Teléfono) con color personalizable.
- 10 Presets de diseño de 1 clic + guardado de presets personalizados en IndexedDB.
- **Criterio MCP:** Aplicar un Preset + Marco CTA + Icono SVG embebido, exportar SVG y verificar que el archivo contiene el marco y el logo embebidos sin enlaces externos.

### HITO 3: Verificador Óptico Real (`jsQR` Worker) y Lector / Clonador
- Crear `verify.worker.ts` usando `jsQR` que analiza automáticamente el canvas renderizado tras el debounce y compara el string decodificado contra el payload real.
- Mostrar semáforo real en el panel derecho: *"✓ Decodificado y verificado"* o *"✗ Fallo de lectura óptica"*.
- Botón **"Test de Estrés"**: aplica desenfoque leve + reducción de contraste en un canvas offscreen y prueba si sigue siendo legible.
- Nueva vista/pestaña **"Escanear / Clonar QR"**: soporta carga de imagen, pegado desde portapapeles (`Ctrl+V`) y cámara web (`getUserMedia`), muestra el contenido crudo + tipo detectado y ofrece botón **"Importar al Editor"** para rediseñarlo.
- **Criterio MCP:** Comprobar que un QR normal muestra verificación positiva en el worker, y al forzar contraste ilegible (ej. blanco sobre blanco) el verificador cambia a fallo real.

### HITO 4: Generación Masiva (Batch), Imprenta PDF, PWA y GitHub Pages
- Nueva vista/pestaña **"Modo Lote (Batch)"**: importar `.csv` o pegar lista línea por línea, elegir columna de contenido y columna de nombre de archivo, ejecutar generación en `batch.worker.ts` con barra de progreso y descargar `.zip` (`JSZip`) aplicando el estilo activo.
- Exportación completa:
  - PNG / WebP / JPEG (`512`, `1024`, `2048`, `4096 px`).
  - SVG vectorial puro (con Marco CTA y logo).
  - **PDF vectorial real** (`jsPDF` + `svg2pdf.js`) en 3 modos:
    1. QR individual con dimensiones exactas en milímetros (ej. `50 × 50 mm`).
    2. Cartel imprimible A5/A4 (título + QR + datos legibles abajo, ideal Wi-Fi o Alias/CBU).
    3. Planilla A4 de stickers/etiquetas en grilla configurable (ej. `3×4`) con líneas guía de corte.
- Web Share API (`navigator.share`) en dispositivos compatibles + atajos de teclado (`Ctrl+S`, `Ctrl+C`, `Ctrl+Z`, `Ctrl+Y`).
- Configurar PWA completa (`vite-plugin-pwa` con iconos locales `192x192`, `512x512` y precache offline) + metadatos Open Graph absolutos.
- Crear `.github/workflows/deploy.yml` para despliegue automático en GitHub Pages en cada push a `main`.
- **Criterio MCP:** Ejecutar build final de producción, probar generación Batch de 5 QRs descargando `.zip` no vacío, generar un PDF no vacío y confirmar 0 errores de consola y 0 scroll horizontal en mobile y desktop.