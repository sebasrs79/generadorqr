# Generador de Códigos QR Constitution

## Core Principles

### I. Ejecución 100% Client-Side, Privacidad y PWA Offline-First (Zero-Backend)
Todo el cómputo, validación matemática, decodificación óptica, procesamiento de imágenes/logos, generación por lotes y exportación de archivos MUST ejecutarse exclusivamente en el navegador del usuario.
- Queda terminantemente prohibido (MUST NOT) implementar backend en tiempo de ejecución, enviar datos ingresados por el usuario, URLs, payloads o imágenes a servidores externos o incorporar telemetría/analítica de terceros (aislamiento local ISO/IEC 27001).
- Toda persistencia de historial, miniaturas, logos (`Blob`) y presets personalizados MUST residir localmente en el navegador mediante IndexedDB (`idb-keyval`), superando el límite de 5 MB de `localStorage`.
- La aplicación MUST operar como una Progressive Web App (PWA) **offline-first** instalable mediante `vite-plugin-pwa`, con assets precacheados localmente y desplegable de forma estática en GitHub Pages (`base: './'` + flujo automatizado de GitHub Actions).
- **Razón**: Garantiza privacidad absoluta sin transferencia de información sensible, elimina costos y puntos únicos de falla en servidores y asegura operación continua en entornos industriales o móviles sin conectividad.

### II. Stack Tecnológico Estricto y Cero Dependencias Externas en Runtime
El proyecto MUST construirse exclusivamente sobre el stack aprobado y empaquetado localmente vía npm, sin cargas remotas en tiempo de ejecución.
- **Stack obligatorio**: Vite + React + TypeScript (`strict: true`), Tailwind CSS, Zustand (estado único con historial Undo/Redo), IndexedDB (`idb-keyval`), Web Workers (`verify.worker.ts` y `batch.worker.ts`), `qr-code-styling`, `jsqr`, `jszip`, `jspdf`, `svg2pdf.js`, `lucide-react` y `vite-plugin-pwa`.
- Queda terminantemente prohibido (MUST NOT) utilizar Next.js, frameworks SSR, CDNs externos en tiempo de ejecución (`<script src="https://...">`, fuentes o iconos remotos) o llamadas a `document.write()`.
- Toda funcionalidad de negocio (decodificación `jsQR`, validación matemática de CBU/CVU, almacenamiento IndexedDB, generación masiva ZIP, exportación vectorial PDF y Service Worker PWA) MUST operar con implementaciones reales; quedan prohibidos (MUST NOT) los mocks o simulaciones en código productivo.
- **Razón**: Elimina riesgos de cadena de suministro en runtime, evita fallos en modo offline, asegura rendimiento determinista en el navegador y garantiza compatibilidad total con GitHub Pages.

### III. Cumplimiento Normativo ISO/IEC 18004, WCAG/ISO 9241-110 y Ergonomía HMI ISA-101
La simbología generada y la interfaz hombre-máquina MUST cumplir rigurosamente los estándares ópticos, de accesibilidad y de ergonomía industrial.
- **ISO/IEC 18004 (Simbología QR)**:
  - La Quiet Zone MUST calcularse dinámicamente para garantizar al menos **4 módulos reales** alrededor de la matriz ($M = 17 + 4V$, aplicando `marginPx = Math.ceil((size * 4) / (M + 8))`), prohibiendo márgenes porcentuales fijos insuficientes.
  - Cuando exista un logo central activo, el nivel de corrección de error (ECC) MUST forzarse y bloquearse automáticamente en nivel `H` (30% de redundancia).
  - El motor de diagnóstico MUST detectar y mostrar una alerta explícita de **polaridad invertida** cuando la luminancia relativa del fondo sea menor o igual a la de los módulos (`luminance(bg) <= luminance(foreground)`).
- **WCAG 2.1 / ISO 9241-110**:
  - El contraste cromático entre módulos/degradados y fondo MUST evaluarse en tiempo real frente al umbral mínimo **≥ 4.5:1** (usando el peor caso de los colores del degradado), advirtiendo explícitamente ante incumplimiento.
  - Todos los controles de interfaz MUST mantener contraste ≥ 4.5:1, navegación completa por teclado, roles ARIA semánticos y etiquetas descriptivas.
- **Ergonomía HMI ISA-101**:
  - La aplicación MUST iniciar en **modo oscuro HMI** de bajo deslumbramiento por defecto y ofrecer conmutación completa a **modo claro** de alto contraste.
  - Todos los controles interactivos primarios MUST respetar objetivos táctiles mínimos **≥ 48×48 px** e incluir barra ergonómica de zona de pulgar en pantallas móviles (`< 960px`).
- **Razón**: Asegura legibilidad óptica real en lectores físicos y móviles, previene fatiga visual en jornadas prolongadas y garantiza usabilidad sin fricción en dispositivos táctiles y de escritorio.

### IV. Arquitectura Modular, Clean Code e Interoperabilidad (`window.QRToolEngine` v3)
El código base MUST estructurarse en capas modulares fuertemente tipadas, manteniendo compatibilidad hacia atrás con el ecosistema existente y preservando la autoría del proyecto.
- **Separación de responsabilidades**: El código MUST organizarse bajo `src/core/`, `src/workers/`, `src/services/`, `src/store/` y `src/components/`, con un único store reactivo en Zustand (Undo/Redo de al menos 30 estados) que elimine desincronizaciones entre formularios, estilos, vista previa e historial.
- **Clean Code y TypeScript Estricto**: Todo el código MUST compilar con `strict: true`, evitar `any` injustificados, aislar algoritmos puros sin acoplamiento al DOM (validadores, estándares, compiladores de payloads), evitar números mágicos y aplicar manejo defensivo `try/catch` con retroalimentación clara en toda operación I/O asíncrona.
- **Interoperabilidad obligatoria (`window.QRToolEngine` v3)**:
  - MUST exponer el contrato global `window.QRToolEngine` versión 3 con soporte para `getState()`, `loadState()`, `importLogo()`, `exportVectorSVG()` y `exportRasterBlob()`.
  - MUST escuchar el evento `tool:qr-import`, emitir `tool:qr-updated` ante cambios de estado y soportar inicialización declarativa mediante parámetros de URL (`URLSearchParams`).
- **Atribución obligatoria**: La aplicación MUST conservar de manera visible e íntegra la atribución `© 2026 Sebastian Raul Saldias`.
- **Razón**: Maximiza la mantenibilidad a largo plazo, habilita integración fluida con herramientas externas del ecosistema y protege la propiedad intelectual del autor.

### V. Verificabilidad Real, Compuertas por Hito y Trazabilidad (`agentmemory`)
Ningún hito ni cambio funcional MUST considerarse completado sin superar compuertas automatizadas de compilación, verificación real en navegador mediante MCP y registro persistente en memoria.
- **Ejecución secuencial por hitos**: Queda prohibido (MUST NOT) iniciar el hito `N+1` sin que el hito `N` haya superado todas sus compuertas y recibido confirmación explícita del usuario.
- **Compuerta de Compilación (Build Gate)**: Cada hito MUST aprobar `npx tsc --noEmit` con 0 errores de tipos y `npm run build` con 0 errores de empaquetado.
- **Compuerta de Navegador Real (MCP Browser Gate)**: Cada hito MUST verificarse sobre el build real usando los servidores MCP `playwright` y `chrome-devtools`, validando obligatoriamente:
  - **0 errores de consola** y 0 excepciones no controladas.
  - **0 peticiones de red fallidas** (404/500) y 0 dependencias externas rotas.
  - **0 scroll horizontal** comprobado en resoluciones `1440×900` (desktop) y `390×844` (mobile).
  - Ejecución real de los flujos E2E definidos para el hito.
- **Persistencia en `agentmemory`**: Las decisiones técnicas, auditorías y el estado verificado de cada hito MUST guardarse en el MCP `agentmemory` al cierre de cada etapa.
- **Razón**: Elimina regresiones silenciosas, sustituye suposiciones por evidencia reproducible en navegador real y mantiene continuidad verificable entre sesiones.

## Estándares Técnicos y Restricciones de Implementación

- **Entorno de Ejecución y Despliegue**:
  - Navegadores modernos Evergreen (Chrome, Edge, Firefox, Safari) con soporte de ES2020+, IndexedDB, Web Workers, Canvas/SVG y Service Workers.
  - Configuración de Vite con `base: './'` y despliegue continuo a GitHub Pages mediante `.github/workflows/deploy.yml`.
  - Metadatos Open Graph y Twitter Cards con URLs absolutas válidas hacia el dominio publicado (`https://sebasrs79.github.io/generadorqr/`).
- **Rendimiento de Renderizado y Hilos**:
  - Vista previa interactiva renderizada a `400px` con *debounce* de `120ms`; resoluciones altas (`512`, `1024`, `2048`, `4096 px`) reservadas exclusivamente para exportación.
  - Auto-verificación óptica con `jsQR` (incluido Test de Estrés) y generación masiva CSV/Lista a ZIP ejecutadas obligatoriamente en Web Workers dedicados para evitar bloqueos del hilo principal.
- **Capacidades Funcionales Obligatorias**:
  - 8 compiladores de payload tipados y validados (URL/Texto, Wi-Fi con escape ISO, WhatsApp, vCard 3.0, Bancos Argentina con validador matemático oficial CBU/CVU de 22 dígitos, Calendario `VEVENT`, Geolocalización con extractor de Google Maps y Comunicación rápida).
  - Exportación multiformato real: PNG, WebP, JPEG, SVG vectorial puro (con marco CTA y logo embebidos sin enlaces externos) y PDF vectorial real en milímetros (`jsPDF` + `svg2pdf.js`: individual, cartel A5/A4 y planilla de stickers A4).
  - Sanitización y validación estricta de MIME/tamaño en logos cargados por el usuario.

## Calidad de Desarrollo, Compuertas por Hito y Protección del Repositorio

Todo incremento, refactorización o hito sobre el repositorio MUST cumplir las siguientes reglas operativas:
1. **Protección del Directorio (Migración In-Place)**:
   - Queda prohibido (MUST NOT) ejecutar comandos de scaffolding destructivos (como `npm create vite .` que sobrescriban o eliminen archivos existentes).
   - Se MUST conservar intactos `.git/`, `.specify/`, `README.md` y `WORKFLOW.md`.
   - Toda ruta de terminal/PowerShell que referencie el workspace con espacios (`"Z:\Proyectos PROG\Generador-QR"`) MUST ir entrecomillada.
2. **Higiene Git y `.gitignore`**:
   - Antes de ejecutar `npm install`, MUST existir un archivo `.gitignore` en la raíz excluyendo `node_modules/`, `dist/`, `dev-dist/`, `.vite/`, `*.local` y archivos temporales.
   - Todo desarrollo de la migración v3 MUST ejecutarse en la rama `feat/v3-modular-suite` creada desde `main` debidamente respaldado, con commits atómicos por hito aprobado.
3. **Verificación de Cierre de Hito**:
   - `npx tsc --noEmit` exitoso (código de salida 0).
   - `npm run build` exitoso (código de salida 0).
   - Auditoría real en MCP `playwright` + `chrome-devtools`: 0 errores de consola, 0 peticiones fallidas, 0 scroll horizontal en `1440×900` y `390×844`, y validación de criterios E2E del hito.
   - Registro del estado verificado y decisiones clave en MCP `agentmemory`.

## Governance

- **Supremacía Constitucional**: Esta Constitución define los principios, restricciones tecnológicas y compuertas no negociables del proyecto. Todo artefacto de especificación (`spec.md`), plan técnico (`plan.md`), lista de tareas (`tasks.md`) y código fuente MUST alinearse estrictamente con este documento.
- **Procedimiento de Enmienda**:
  - Toda modificación a principios, stack permitido o compuertas de calidad MUST documentar el motivo, el impacto arquitectónico y el plan de migración antes de aplicarse.
  - Cada enmienda MUST registrarse mediante el comando `/speckit-constitution`, incluir su informe de impacto y actualizar la versión y fecha de enmienda en el pie de este documento.
- **Política de Versionado Semántico**:
  - **MAJOR (X.0.0)**: Eliminación o redefinición incompatible de principios rectores, cambio de stack base o alteración de restricciones fundamentales.
  - **MINOR (X.Y.0)**: Incorporación de nuevos principios, estándares normativos o compuertas de calidad adicionales.
  - **PATCH (X.Y.Z)**: Clarificaciones de redacción, correcciones tipográficas o refinamientos sin impacto semántico.
- **Revisión de Cumplimiento**: Todas las fases del pipeline Spec Kit (`/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-analyze`, `/speckit-implement`) y las revisiones de cierre de hito MUST validar el cumplimiento explícito de esta Constitución y de `WORKFLOW.md`.

**Version**: 2.0.0 | **Ratified**: 2026-11-09 | **Last Amended**: 2026-12-08
