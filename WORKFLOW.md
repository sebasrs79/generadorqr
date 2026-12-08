# WORKFLOW DE EJECUCIÓN — GENERADOR QR SUITE PRO (v3)

Este documento define las reglas operativas obligatorias para cualquier agente (Antigravity) que trabaje en este repositorio.

## 1. Principios No Negociables
- **Fuente de verdad:** `PROJECT_SPEC.md` gobierna el alcance, la arquitectura y los criterios de aceptación. No inventar requisitos fuera de especificación ni recortar funciones obligatorias.
- **Cero mocks / Cero simulaciones:** Toda función (verificador `jsQR`, validador CBU, IndexedDB, Batch CSV→ZIP, exportación PDF vectorial, PWA) debe operar con datos y APIs reales.
- **Ejecución secuencial por hitos:** Prohibido iniciar el Hito `N+1` sin que el Hito `N` haya superado todas sus compuertas de verificación y recibido aprobación explícita del usuario.
- **Preservación de identidad y compatibilidad:** Conservar la atribución de autoría (`Sebastian Raul Saldias`), el estándar visual HMI oscuro y la interoperabilidad del objeto global `window.QRToolEngine`.

## 2. Ciclo Obligatorio por Cada Hito
1. **Lectura y Auditoría:** Leer `PROJECT_SPEC.md` y revisar los archivos afectados antes de editar.
2. **Plan Breve:** Listar los archivos a crear/modificar para el hito actual.
3. **Implementación Modular:** Escribir código TypeScript estricto (`strict: true`), limpio, sin `any` innecesarios y sin CDNs externos ni `document.write()`.
4. **Compuerta de Compilación (Build Gate):**
   - Ejecutar `npx tsc --noEmit` (0 errores).
   - Ejecutar `npm run build` (0 errores de bundling).
5. **Compuerta de Verificación Real (MCP Browser Gate):**
   - Levantar el build con `npm run preview` (o `npm run dev`).
   - Usar **Playwright MCP** o **Chrome DevTools MCP** para auditar:
     - Consola del navegador: **0 errores y 0 excepciones no controladas**.
     - Red: **0 peticiones fallidas (404/500)** y 0 dependencias externas rotas.
     - Responsive: comprobar **0 scroll horizontal** en `1440x900` (desktop) y `390x844` (mobile).
     - Flujos E2E específicos del hito (detallados en `PROJECT_SPEC.md`).
6. **Reporte y Pausa:** Entregar un reporte conciso (archivos tocados, resultado de build, evidencia de verificación MCP) y **detenerse esperando confirmación del usuario** para avanzar al siguiente hito.

## 3. Reglas de Git y Despliegue
- Trabajar en la rama `feat/v3-modular-suite` (crearla desde `main` al inicio del Hito 1).
- Hacer un commit atómico y descriptivo al finalizar cada hito aprobado (`feat(hito-1): ...`).
- Nunca commitear `node_modules/`, `dist/`, archivos temporales ni cachés locales.
- Al finalizar el Hito 4, confirmar que `.github/workflows/deploy.yml` publica correctamente en GitHub Pages.