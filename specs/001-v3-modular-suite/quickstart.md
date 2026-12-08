# Quickstart & Milestone Verification Guide: Generador de Códigos QR Pro (v3)

**Feature**: `001-v3-modular-suite` | **Branch**: `feat/v3-modular-suite`

Guía ejecutable para validar cada hito contra las compuertas obligatorias definidas en `.specify/memory/constitution.md` v2.0.0 y `WORKFLOW.md`.

## 1. Prerrequisitos y Reglas del Workspace
- Directorio de trabajo (siempre entrecomillado en PowerShell): `"Z:\Proyectos PROG\Generador-QR"`
- Node.js 20+ y npm disponibles.
- `.gitignore` presente en la raíz antes de ejecutar `npm install`.
- Rama activa: `feat/v3-modular-suite` (sin tocar `main`).

## 2. Compuerta de Compilación (Obligatoria en cada Hito)

```powershell
Set-Location "Z:\Proyectos PROG\Generador-QR"
npx tsc --noEmit
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
```
- **Resultado esperado:** Código de salida `0` en ambos comandos, sin errores de tipos ni errores de empaquetado.

## 3. Compuerta de Navegador Real (MCP `playwright` + `chrome-devtools`)

Levantar el build real:
```powershell
Set-Location "Z:\Proyectos PROG\Generador-QR"
npm run preview -- --port 4173 --strictPort
```

Validaciones transversales obligatorias en **todos los hitos** sobre `http://localhost:4173`:
1. **Consola:** 0 errores (`console.error`) y 0 excepciones no controladas (`pageerror`).
2. **Red:** 0 respuestas HTTP 4xx/5xx y 0 solicitudes hacia CDNs externos (todo servido desde `localhost:4173`).
3. **Responsive y Ergonomía:**
   - En `1440×900` (desktop): `document.documentElement.scrollWidth <= window.innerWidth` (0 scroll horizontal).
   - En `390×844` (mobile): `document.documentElement.scrollWidth <= window.innerWidth` (0 scroll horizontal), barra *thumb-zone* visible y objetivos táctiles primarios `>= 48px`.
4. **Identidad:** Footer visible con `© 2026 Sebastian Raul Saldias` y objeto global `window.QRToolEngine.version === '3.0.0'`.

## 4. Escenarios E2E por Hito

- **Hito 1 (Base Modular, 8 Payloads, ISO, IndexedDB, Bridge):**
  1. Verificar modo oscuro por defecto y conmutación a modo claro.
  2. Crear y guardar un QR **Wi-Fi** y luego un QR **Banco (CBU/CVU)** probando primero un dígito verificador inválido (debe mostrar error) y luego uno válido.
  3. Restaurar el QR Wi-Fi desde el historial IndexedDB y verificar que la pestaña activa cambia a `Wi-Fi` y todos los inputs coinciden exactamente.
  4. Verificar alerta explícita de *Polaridad Invertida* al elegir fondo oscuro con puntos claros, calculadora de distancia (30 cm, 1 m, 3 m), Undo/Redo (`Ctrl+Z`/`Ctrl+Y`) y consulta `window.QRToolEngine.getState()`.

- **Hito 2 (Estudio Visual Pro, Marcos CTA, Iconos SVG y Presets):**
  1. Aplicar uno de los 10 Presets de 1 clic, activar un Marco CTA editable y seleccionar un icono local de la galería SVG con color personalizado.
  2. Confirmar bloqueo automático de ECC en Nivel `H` (30%) y vista de cuadrícula de ajedrez al activar fondo transparente.
  3. Exportar SVG y verificar que el archivo contiene el Marco CTA y el logo embebidos con **0 URLs externas**.

- **Hito 3 (Verificador Óptico `jsQR` Worker y Lector/Clonador):**
  1. Verificar semáforo positivo (*"✓ Decodificado y verificado"*) para un QR estándar tras el debounce.
  2. Forzar colores ilegibles (`#FFFFFF` sobre `#FFFFFF`) y confirmar que el worker reporta *"✗ Fallo de lectura óptica"*.
  3. Ejecutar **Test de Estrés** y confirmar respuesta real del worker.
  4. En **Escanear / Clonar QR**, subir una imagen QR y un QR con payload `javascript:alert(1)`: comprobar alerta de seguridad sin ejecución y botón **"Importar al Editor"** funcional para un QR legítimo.

- **Hito 4 (Batch CSV->ZIP, PDF Vectorial, PWA y GitHub Pages):**
  1. En **Modo Lote**, importar/pegar 5+ ítems (incluyendo uno con nombre `=CMD|../hack`) y descargar `.zip` no vacío verificando saneamiento del nombre de archivo y progreso sin bloqueo.
  2. Exportar PDF vectorial no vacío en los 3 modos (individual en mm, cartel A5/A4, stickers A4).
  3. Verificar manifest PWA (`192×192`, `512×512`), registro del Service Worker, metadatos Open Graph absolutos (`https://sebasrs79.github.io/generadorqr/`) y archivo `.github/workflows/deploy.yml`.
