# Feature Specification: Generador de Códigos QR Pro (v3 Modular Suite)

**Feature Branch**: `feat/v3-modular-suite`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "Migrar in-place Generador-QR v2 monolítico hacia una suite profesional 100% Client-Side, modular, Offline-First (PWA) desplegable en GitHub Pages (`https://sebasrs79.github.io/generadorqr/`), corrigiendo los 7 bugs legados y entregando en 4 hitos secuenciales: (1) Base modular, estado único con deshacer/rehacer, 8 tipos de contenido validados, estándares ISO/WCAG/ISA-101, historial local persistente e interoperabilidad `window.QRToolEngine` v3; (2) Estudio Visual Pro con fondo transparente, marcos CTA vectoriales, galería local de iconos SVG, motor de logo y 10 presets + presets propios; (3) Verificador óptico real en segundo plano con Test de Estrés y Lector/Inspector/Clonador de QR con sanitización segura; (4) Generación masiva CSV/Lista a ZIP con protección contra inyección, exportación PDF vectorial en milímetros (individual, cartel A5/A4 y planilla de stickers A4), app instalable offline y despliegue automatizado."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Generación Profesional de QR con 8 Contenidos Validados, Diagnóstico ISO/WCAG e Historial Persistente (Priority: P1 — Hito 1)

Un operador, comercio o técnico abre la aplicación en escritorio o móvil (en modo oscuro ergonómico por defecto, con posibilidad de cambiar a modo claro), selecciona cualquiera de los 8 tipos de contenido soportados, ingresa sus datos con validación inmediata en pantalla y observa la vista previa del código QR junto con su diagnóstico óptico en tiempo real (zona silenciosa real de al menos 4 módulos, contraste mínimo 4.5:1, alerta de polaridad invertida y calculadora de distancia mínima de escaneo). Puede deshacer o rehacer cambios recientes (`Ctrl+Z` / `Ctrl+Y`), guardar automáticamente cada generación en su historial local persistente con miniaturas, exportar o importar su configuración en JSON y restaurar cualquier registro histórico sincronizando exactamente la pestaña activa y todos los campos del formulario. Asimismo, herramientas externas pueden integrarse mediante `window.QRToolEngine` v3 y parámetros de URL al arrancar.

**Why this priority**: Constituye el núcleo funcional autónomo (MVP) de la v3, resuelve los 7 defectos críticos del monolito v2 (desincronización al restaurar historial, límite de 5 MB, cálculo erróneo de Quiet Zone, falso positivo en polaridad invertida, render sin debounce a 1024 px, dependencias externas vía CDN/`document.write` y metadatos Open Graph relativos) y establece la ergonomía HMI e interoperabilidad obligatoria.

**Independent Test**: Se verifica de forma completa guardando un código QR de tipo Wi-Fi y otro de tipo Banco Argentina (CBU/CVU validado matemáticamente) en el historial local, restaurando el primero y comprobando que la pestaña activa cambia a Wi-Fi, todos los campos se repueblan con exactitud, la vista previa respeta la Quiet Zone dinámica ≥ 4 módulos, la polaridad invertida dispara alerta explícita y el historial de deshacer/rehacer revierte y reaplica cambios sin perder estado.

**Acceptance Scenarios**:

1. **Given** la aplicación cargada en modo oscuro HMI por defecto, **When** el usuario cambia entre modo oscuro y modo claro, **Then** todas las superficies y controles conservan contraste ≥ 4.5:1, objetivos táctiles ≥ 48×48 px y cero desplazamiento horizontal en escritorio (`1440×900`) y móvil (`390×844`).
2. **Given** la pestaña Wi-Fi activa, **When** el usuario completa SSID, seguridad WPA/WPA2/WPA3-SAE, contraseña y red oculta y exporta el QR, **Then** el payload cumple el formato de escape Wi-Fi estándar, se registra con miniatura en el historial local persistente y al restaurarlo después de crear un QR de Banco (CBU), la pestaña vuelve a Wi-Fi con cada campo exactamente restaurado.
3. **Given** la pestaña Bancos Argentina activa, **When** el usuario ingresa un CBU/CVU de 22 dígitos con error en alguno de los dos dígitos verificadores oficiales, **Then** el sistema indica inmediatamente el error de verificación matemática antes de exportar; cuando los 22 dígitos pasan ambos bloques verificadores, muestra confirmación válida.
4. **Given** la pestaña Geolocalización activa, **When** el usuario pega un enlace de Google Maps con formato `@lat,lng` o `?q=lat,lng`, **Then** el sistema extrae automáticamente latitud y longitud y genera el payload `geo:lat,lng`.
5. **Given** un QR con fondo más oscuro que los módulos (polaridad invertida), aunque el ratio numérico supere 4.5:1, **When** se evalúa el diagnóstico óptico, **Then** el panel muestra una advertencia explícita de *Polaridad Invertida* además del cálculo de ratio de contraste, Quiet Zone real (≥ 4 módulos según versión de matriz) y tabla de tamaño físico recomendado para 30 cm, 1 m y 3 m.
6. **Given** una sesión de edición con múltiples cambios consecutivos, **When** el usuario ejecuta Deshacer (`Ctrl+Z`) y Rehacer (`Ctrl+Y`), **Then** puede recorrer al menos 30 estados previos y posteriores sincronizando vista previa, formularios y estilos.
7. **Given** la aplicación abierta con parámetros de URL (`?tab=wifi&ssid=...&preset=...`) o invocada mediante `window.QRToolEngine` v3 (`tool:qr-import`, `getState()`, `loadState()`, `importLogo()`, `exportVectorSVG()`, `exportRasterBlob()`), **Then** el estado se inicializa o actualiza correctamente y emite el evento `tool:qr-updated`.

---

### User Story 2 - Estudio Visual Pro, Fondo Transparente, Marcos CTA Vectoriales, Logo y Presets (Priority: P2 — Hito 2)

Un diseñador o propietario de negocio personaliza la estética completa del código QR con colores independientes para puntos (sólido, degradado lineal con ángulo o degradado radial), marco exterior de esquinas y punto interior de esquinas; activa opcionalmente un fondo transparente real con guía visual de cuadrícula de ajedrez en el visor; añade un marco vectorial con llamada a la acción (CTA) personalizable ("Sin marco", "ESCANÉAME", "WI-FI GRATIS", "VER MENÚ", "PAGAR AQUÍ", "AGENDAR"); inserta un logotipo propio mediante arrastrar y soltar (con forma cuadrada, redondeada o circular, tamaño y halo configurables) o elige un icono vectorial de la galería local embebida personalizando su color; y aplica cualquiera de los 10 presets profesionales en un clic o guarda sus propios presets reutilizables localmente.

**Why this priority**: Diferencia la suite de un generador básico al entregar piezas gráficas listas para marca e impresión con control independiente de cada capa visual y cumplimiento garantizado de nivel de corrección de error `H` (30%) al incorporar logo.

**Independent Test**: Se verifica aplicando un preset profesional de 1 clic, activando un marco CTA con texto editado, seleccionando un icono de la galería local embebida con color personalizado (confirmando bloqueo automático de ECC en Nivel `H`), activando fondo transparente y exportando en SVG para confirmar que el archivo vectorial contiene el marco CTA y el icono embebidos sin enlaces externos.

**Acceptance Scenarios**:

1. **Given** el estudio visual abierto, **When** el usuario configura colores independientes para puntos (sólido o degradado), marco de esquina exterior y punto de esquina interior, **Then** la vista previa refleja los tres estilos de forma independiente y el diagnóstico de contraste evalúa el peor caso de luminancia contra el fondo.
2. **Given** la opción de fondo transparente activada, **When** el usuario inspecciona el visor y exporta en PNG, WebP o SVG, **Then** el visor muestra cuadrícula de transparencia (tablero de ajedrez) y los archivos exportados preservan canal alfa real (y si elige JPEG, el sistema informa y aplica color de fondo sólido de respaldo para no corromper la lectura).
3. **Given** un marco CTA seleccionado (ej. "WI-FI GRATIS"), **When** el usuario edita el texto del CTA, color de marco, color de texto y radio de borde y descarga el SVG o PNG, **Then** el marco vectorial forma parte integral del archivo exportado respetando la Quiet Zone del código interno.
4. **Given** un logo subido por el usuario o elegido de la galería local de 10 iconos (Wi-Fi, WhatsApp, Banco, Ubicación, Calendario, Instagram, YouTube, LinkedIn, Web, Teléfono), **When** el logo está activo, **Then** el nivel ECC se fuerza y bloquea automáticamente en `H` (30%), y permite ajustar recorte (cuadrado, redondeado, circular), tamaño y halo.
5. **Given** una configuración visual personalizada, **When** el usuario guarda un preset propio o selecciona uno de los 10 presets incorporados, **Then** el preset persiste entre recargas y se aplica en un clic sin perder el contenido del payload actual.

---

### User Story 3 - Verificación Óptica Real en Segundo Plano, Test de Estrés y Lector/Clonador Seguro (Priority: P3 — Hito 3)

Antes de imprimir o distribuir un código QR, el usuario recibe confirmación objetiva y automatizada de legibilidad mediante una decodificación óptica real ejecutada en segundo plano que compara el texto decodificado contra el contenido configurado, mostrando un semáforo claro (*"Decodificado y verificado"* o *"Fallo de lectura óptica"*). Además, puede ejecutar un **Test de Estrés** que simula condiciones adversas (desenfoque leve y pérdida de contraste) para comprobar resiliencia real. En la vista **Escanear / Clonar QR**, puede decodificar un código existente desde archivo de imagen, pegado desde el portapapeles (`Ctrl+V`) o cámara del dispositivo, inspeccionar su contenido crudo y tipo detectado de forma segura (sin ejecutar enlaces ni scripts peligrosos) y transferir los datos con un clic al editor para rediseñarlo.

**Why this priority**: Elimina la incertidumbre de los QR decorados que parecen legibles pero fallan al imprimirse y cierra el ciclo completo de trabajo permitiendo auditar y clonar códigos existentes de forma segura y 100% local.

**Independent Test**: Se verifica observando que un QR con alto contraste muestra verificación óptica positiva tras el debounce, cambiando los colores a una combinación ilegible (ej. blanco sobre blanco) y confirmando que el semáforo cambia a fallo real, ejecutando el Test de Estrés y decodificando una imagen QR en el Lector/Clonador para importarla al editor.

**Acceptance Scenarios**:

1. **Given** un QR renderizado con contraste conforme, **When** concluye el debounce de actualización, **Then** la verificación óptica en segundo plano decodifica el lienzo sin congelar la interfaz, compara el resultado contra el payload compilado y muestra *"✓ Decodificado y verificado"*.
2. **Given** un QR configurado con contraste ilegible (ej. módulos `#FFFFFF` sobre fondo `#FFFFFF`), **When** corre la verificación óptica, **Then** el semáforo cambia a *"✗ Fallo de lectura óptica"* sin falsos positivos.
3. **Given** un QR verificado, **When** el usuario presiona **"Test de Estrés"**, **Then** el sistema evalúa una copia con desenfoque leve y contraste reducido e informa si el símbolo supera o falla la prueba de condiciones adversas.
4. **Given** la vista **Escanear / Clonar QR**, **When** el usuario sube una imagen QR, pega una imagen con `Ctrl+V` o escanea con la cámara web, **Then** se muestra el contenido crudo escapado como texto plano seguro, el tipo detectado (URL, Wi-Fi, vCard, WhatsApp, Banco, Evento, Geo, Comunicación o Texto) y una alerta de seguridad si detecta esquemas peligrosos (`javascript:`, `data:`, `vbscript:`) o URLs sospechosas, sin autoejecutar ni navegar automáticamente.
5. **Given** un QR decodificado en el Lector/Clonador, **When** el usuario pulsa **"Importar al Editor"**, **Then** la aplicación cambia al editor, selecciona la pestaña correspondiente al tipo detectado y rellena los campos editables para rediseñarlo.

---

### User Story 4 - Modo Lote (Batch CSV/Lista a ZIP), Imprenta PDF Vectorial, PWA Offline y Publicación (Priority: P4 — Hito 4)

Un usuario con necesidades operativas o de imprenta genera decenas o cientos de códigos QR en lote importando un archivo `.csv` o pegando una lista línea por línea, asigna la columna de contenido y la columna de nombre de archivo, sigue el progreso en vivo sin que la aplicación se trabe y descarga un archivo `.zip` que aplica el estilo visual activo con nombres de archivo saneados y seguros. Para trabajos de impresión, exporta en PNG/WebP/JPEG (`512`, `1024`, `2048`, `4096 px`), SVG vectorial puro o **PDF vectorial real en milímetros** en tres modos: QR individual a medida exacta (ej. `50 × 50 mm`), cartel imprimible A5/A4 con título y datos legibles (ideal Wi-Fi o Alias/CBU) y planilla A4 de stickers en grilla configurable (ej. `3×4`) con guías de corte. La aplicación soporta compartir nativamente en dispositivos compatibles, atajos de teclado (`Ctrl+S`, `Ctrl+C`, `Ctrl+Z`, `Ctrl+Y`), instalación offline completa como PWA y publicación automatizada en `https://sebasrs79.github.io/generadorqr/`.

**Why this priority**: Completa la transformación hacia una suite profesional de productividad e imprenta autosuficiente, utilizable sin internet y desplegada de forma continua.

**Independent Test**: Se verifica generando un lote de al menos 5 QRs desde CSV/lista y descargando un `.zip` no vacío válido con archivos correctamente nombrados, generando un PDF vectorial no vacío en cada uno de los 3 modos, confirmando la instalación offline (manifiesto y recursos precacheados sin peticiones externas) y validando 0 errores de consola y 0 scroll horizontal en escritorio y móvil.

**Acceptance Scenarios**:

1. **Given** la vista **Modo Lote (Batch)** y un estilo activo en el editor, **When** el usuario carga un CSV o pega 5+ líneas, selecciona columnas de contenido y nombre y pulsa generar, **Then** el proceso muestra una barra de progreso real sin bloquear la interfaz y descarga un archivo `.zip` no vacío conteniendo cada QR renderizado con el estilo activo.
2. **Given** un archivo CSV con nombres o celdas maliciosas (ej. fórmulas `=CMD|...`, `+`, `-`, `@`, rutas `../../etc/passwd` o caracteres `<script>`), **When** el usuario previsualiza, genera el ZIP o exporta resúmenes, **Then** los nombres de archivo se sanean estrictamente eliminando traversals y caracteres inválidos, y ningún contenido se interpreta como HTML ejecutable ni fórmula activa.
3. **Given** el panel de exportación en modo PDF, **When** el usuario selecciona (a) QR individual con medidas en mm (ej. `50 × 50 mm`), (b) Cartel A5/A4 con título y datos legibles, o (c) Planilla A4 de stickers en grilla configurable (`cols × rows`) con líneas guía de corte, **Then** cada modo genera y descarga un archivo `.pdf` vectorial real y no vacío con dimensiones físicas fieles.
4. **Given** el usuario operando en escritorio o móvil, **When** utiliza `Ctrl+S` (descargar), `Ctrl+C` (copiar imagen cuando no hay texto seleccionado), `Ctrl+Z` / `Ctrl+Y` (deshacer/rehacer) o el botón de compartir nativo en dispositivos compatibles, **Then** cada acción responde con retroalimentación clara mediante notificación toast.
5. **Given** la aplicación instalada o cargada una vez en producción en `https://sebasrs79.github.io/generadorqr/`, **When** el dispositivo pierde conexión a internet y recarga la aplicación, **Then** la suite completa carga y genera/verifica/exporta códigos QR normalmente con cero errores de consola y metadatos Open Graph absolutos válidos.

---

### Edge Cases

- **Payload vacío o saturación de capacidad QR:** Si el contenido está vacío, el visor muestra un estado guía o placeholder controlado sin romper el generador; si el payload supera el umbral recomendado para el nivel ECC activo (o el límite físico de Versión 40, ~1.273 bytes en nivel H), se muestra alerta de densidad/saturación y se impide un fallo silencioso.
- **Carga de logo inválido o malicioso:** Si el usuario sube un archivo que no es imagen permitida (`PNG`, `JPEG`, `WebP`, `SVG`), excede el límite máximo de tamaño (5 MB) o es un SVG con etiquetas `<script>`, `<foreignObject>` o manejadores `on*` / enlaces remotos `href="http..."`, el sistema rechaza o sanea el SVG antes de renderizarlo y notifica al usuario.
- **Fondo transparente + exportación JPEG:** Dado que JPEG no soporta canal alfa, al exportar en JPEG con fondo transparente activado el sistema sustituye el fondo por blanco (`#FFFFFF`) e informa al usuario mediante aviso no bloqueante para preservar legibilidad.
- **Cámara denegada o inexistente en Lector/Clonador:** Si el usuario rechaza el permiso de cámara o el dispositivo carece de cámara, la interfaz informa el motivo en español claro y mantiene plenamente operativos la carga de imagen y el pegado `Ctrl+V`.
- **Importación de configuración JSON corrupta o de esquema incompatible:** Al importar un `.json` malformado o con campos desconocidos/inválidos, el sistema valida el esquema de forma defensiva, rechaza la importación sin corromper el estado actual y muestra un error descriptivo.
- **Lote CSV grande, filas vacías o nombres duplicados:** Si el CSV contiene filas vacías se omiten reportando el conteo; si existen nombres de archivo duplicados tras sanitizar, se deduplican automáticamente con sufijo numérico (`nombre-2.png`); si el lote supera el límite seguro de memoria del navegador (ej. > 500 ítems), se advierte al usuario y se permite cancelar la operación en curso.
- **Payloads escaneados potencialmente peligrosos:** Al escanear un QR que contiene `javascript:`, `data:text/html`, `vbscript:`, credenciales Wi-Fi o enlaces externos, el contenido se muestra siempre como texto escapado, jamás se abre automáticamente y se destaca una advertencia visual ante esquemas peligrosos.
- **Incompatibilidad del portapapeles o Web Share API:** En navegadores sin soporte para `ClipboardItem` o `navigator.share`, los controles muestran fallback informativo claro sin lanzar excepciones no capturadas.

## Requirements *(mandatory)*

### Functional Requirements

#### Base Modular, Ergonomía HMI y Estado Único (Hito 1)
- **FR-001**: El sistema MUST ejecutarse 100% del lado del cliente sin backend, sin telemetría y sin carga de scripts, fuentes o activos desde CDNs externos en tiempo de ejecución ni llamadas a `document.write()`.
- **FR-002**: El sistema MUST iniciar en modo oscuro HMI de bajo deslumbramiento por defecto y ofrecer conmutación inmediata a modo claro, conservando contraste ≥ 4.5:1 en toda la interfaz, objetivos táctiles ≥ 48×48 px, barra flotante inferior de zona de pulgar en pantallas `< 960px` y 0 scroll horizontal en `1440×900` y `390×844`.
- **FR-003**: El sistema MUST mantener una única fuente de verdad de estado con historial de Deshacer/Rehacer (`Ctrl+Z` / `Ctrl+Y`) de al menos 30 estados consecutivos.
- **FR-004**: El sistema MUST soportar compilación tipada y validación en tiempo real para los 8 tipos de contenido:
  1. URL / Texto libre (con atajos rápidos y medidor de bytes/saturación).
  2. Wi-Fi (SSID, WPA/WPA2/WPA3-SAE/WEP/Abierta, contraseña visible/oculta, red oculta y escape de caracteres especiales).
  3. WhatsApp (selector buscable de código de país, teléfono y mensaje opcional).
  4. vCard 3.0 (nombre, apellido, empresa, cargo, móvil, correo, dirección y sitio web).
  5. Bancos Argentina (CBU/CVU de 22 dígitos con validación matemática oficial de los 2 dígitos verificadores, Alias, Titular, CUIT/CUIL/DNI, Entidad y Link de Pago).
  6. Calendario (`BEGIN:VEVENT` con título, ubicación, fecha/hora de inicio y fin).
  7. Geolocalización (`geo:lat,lng` con extractor automático desde URLs de Google Maps con `@lat,lng` o `?q=lat,lng`).
  8. Comunicación rápida (Email `mailto:`, SMS `SMSTO:` y Llamada `tel:`).
- **FR-005**: El sistema MUST calcular dinámicamente la Quiet Zone real conforme a ISO/IEC 18004 (≥ 4 módulos reales según la versión/densidad $M = 17 + 4V$ del símbolo), reemplazando el porcentaje fijo legado.
- **FR-006**: El sistema MUST evaluar en tiempo real el ratio de contraste de luminancia relativa WCAG (≥ 4.5:1 usando el peor color de degradados), emitir alerta explícita de **Polaridad Invertida** cuando la luminancia del fondo sea menor o igual que la de los módulos, y calcular el tamaño físico mínimo recomendado en centímetros para distancias de escaneo de 30 cm, 1 m y 3 m.
- **FR-007**: El sistema MUST renderizar la vista previa interactiva en resolución optimizada (`400 px`) con debounce de `120 ms` y reservar las resoluciones de alta definición (`512`, `1024`, `2048`, `4096 px`) exclusivamente para exportación.
- **FR-008**: El sistema MUST persistir el historial de generaciones (con miniaturas), logos y presets en almacenamiento local estructurado sin el límite de 5 MB, garantizando sincronización total de pestaña activa, campos de formulario, estilo, marco y logo al restaurar un ítem, además de permitir exportar e importar configuraciones en `.json` validado.
- **FR-009**: El sistema MUST exponer el puente de interoperabilidad global `window.QRToolEngine` v3 (métodos `getState()`, `loadState()`, `importLogo()`, `exportVectorSVG()`, `exportRasterBlob()`, escucha de `tool:qr-import`, emisión de `tool:qr-updated` y lectura inicial de parámetros de URL) y conservar visible la atribución legal `© 2026 Sebastian Raul Saldias`.

#### Estudio Visual Pro, Marcos CTA, Logo y Presets (Hito 2)
- **FR-010**: El sistema MUST permitir configurar de manera independiente el estilo y color de los puntos de matriz (sólido, degradado lineal con ángulo 0°–360° y degradado radial), el marco exterior de esquinas y el punto interior de esquinas.
- **FR-011**: El sistema MUST ofrecer fondo transparente real (canal alfa) con indicador de cuadrícula de ajedrez en el visor y preservación de transparencia en PNG, WebP y SVG.
- **FR-012**: El sistema MUST integrar un compositor de Marcos CTA vectoriales ("Sin marco", "ESCANÉAME", "WI-FI GRATIS", "VER MENÚ", "PAGAR AQUÍ", "AGENDAR") con texto editable, color de marco, color de texto y radio de borde reflejados tanto en la vista previa como en toda exportación raster y vectorial.
- **FR-013**: El sistema MUST proveer un Motor de Logo con carga por arrastrar/soltar (PNG, JPG, WebP y SVG saneado), recorte configurable (cuadrado, redondeado, circular), control de tamaño y halo, bloqueo automático de ECC en Nivel `H` (30%) mientras haya logo activo, y una galería local embebida de 10 iconos SVG con color personalizable (Wi-Fi, WhatsApp, Banco, Ubicación, Calendario, Instagram, YouTube, LinkedIn, Web, Teléfono).
- **FR-014**: El sistema MUST incluir 10 presets profesionales de diseño aplicables en 1 clic sin sobrescribir el contenido del usuario, más la capacidad de guardar, aplicar y eliminar presets personalizados de forma persistente.

#### Verificador Óptico Real y Lector / Clonador (Hito 3)
- **FR-015**: El sistema MUST ejecutar una decodificación óptica real del QR renderizado en segundo plano tras cada actualización con debounce, comparando el texto decodificado contra el payload esperado y mostrando un semáforo verificable (*"✓ Decodificado y verificado"* o *"✗ Fallo de lectura óptica"*).
- **FR-016**: El sistema MUST ofrecer un botón **"Test de Estrés"** que someta una copia del QR a desenfoque leve y reducción de contraste y reporte si continúa siendo decodificable.
- **FR-017**: El sistema MUST proveer la vista **Escanear / Clonar QR** con soporte para archivo de imagen, pegado desde portapapeles (`Ctrl+V`) y cámara web, mostrando el contenido crudo escapado, el tipo de payload detectado y el botón **"Importar al Editor"** para cargar sus datos en la pestaña adecuada.
- **FR-018**: El sistema MUST aplicar sanitización defensiva en el Lector/Clonador: nunca ejecutar ni abrir automáticamente el payload escaneado, detectar y advertir explícitamente esquemas de riesgo (`javascript:`, `data:`, `vbscript:`) y renderizar todo contenido decodificado estrictamente como texto seguro.

#### Modo Lote (Batch), Imprenta PDF Vectorial, PWA y Despliegue (Hito 4)
- **FR-019**: El sistema MUST proveer la vista **Modo Lote (Batch)** para importar archivos `.csv` o pegar listas línea por línea, mapear columna de contenido y columna de nombre de archivo, ejecutar la generación masiva en segundo plano con progreso visible y capacidad de cancelación, y descargar un paquete `.zip` aplicando el estilo visual activo.
- **FR-020**: El sistema MUST proteger el Modo Lote contra inyección CSV/fórmulas (`=`, `+`, `-`, `@`, `\t`, `\r`), XSS y path traversal en nombres de archivo, saneando cada nombre de salida y deduplicando colisiones de forma determinista.
- **FR-021**: El sistema MUST soportar exportación en PNG, WebP y JPEG (`512`, `1024`, `2048`, `4096 px`), SVG vectorial autocontenido (con marco CTA y logo embebidos sin enlaces externos) y **PDF vectorial real en milímetros** en 3 modos:
  1. QR individual con dimensiones exactas configurables en mm (ej. `50 × 50 mm`).
  2. Cartel imprimible A5 o A4 con título, QR vectorial y resumen legible de datos.
  3. Planilla A4 de stickers/etiquetas en grilla configurable (`columnas × filas`) con líneas guía de corte.
- **FR-022**: El sistema MUST ofrecer compartir nativo cuando el navegador soporte Web Share API, atajos de teclado globales (`Ctrl+S`, `Ctrl+C`, `Ctrl+Z`, `Ctrl+Y`), instalación offline completa como PWA con iconos locales (`192×192`, `512×512`), metadatos Open Graph y Twitter Cards con URLs absolutas hacia `https://sebasrs79.github.io/generadorqr/` y flujo de despliegue automatizado a GitHub Pages.

### Key Entities *(include if feature involves data)*

- **QRProjectState**: Representa el estado activo completo del editor; incluye la pestaña de contenido activa, los datos estructurados de los 8 tipos de payload, el payload compilado, la configuración visual (puntos, degradados, esquinas, fondo/alfa, Quiet Zone, nivel ECC), la configuración del Marco CTA y la configuración del Logo activo.
- **QRDiagnosticReport**: Resultado calculado en tiempo real para el símbolo activo; incluye versión de matriz estimada, número de módulos por lado, Quiet Zone en píxeles y módulos, ratio de contraste mínimo WCAG, indicador de polaridad invertida, tabla de tamaño físico recomendado por distancia y resultado de verificación óptica (estado del semáforo y último Test de Estrés).
- **HistoryRecord**: Entrada persistente del historial local; incluye identificador único, marca de tiempo, título descriptivo, tipo de payload, miniatura generada y instantánea serializable completa de `QRProjectState` (incluyendo referencia o datos del logo).
- **DesignPreset**: Configuración reutilizable de estilos visuales (colores, formas, marco CTA y opcionalmente estilo de logo) que se aplica sobre cualquier payload sin alterar el contenido; puede ser predefinido (10 integrados) o creado por el usuario.
- **BatchJobItem**: Registro normalizado dentro de una tarea de generación masiva; incluye índice de fila, contenido de payload, nombre de archivo saneado y estado de procesamiento (pendiente, generado, error).
- **ScanInspectionResult**: Resultado de una lectura en el Lector/Clonador; incluye texto crudo decodificado, tipo semántico inferido, campos estructurados extraídos (si aplica), nivel de advertencia de seguridad y origen de captura (archivo, portapapeles o cámara).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Los usuarios pueden crear, validar, previsualizar y descargar un código QR completo en cualquiera de los 8 tipos de contenido en menos de 45 segundos en el primer uso, con actualización visual percibida en menos de 200 ms tras dejar de escribir.
- **SC-002**: El 100% de los códigos QR restaurados desde el historial local repueblan exactamente la pestaña activa, todos los campos del formulario, el modo de color, las esquinas, el marco CTA y el logo sin desincronización, y soportan almacenar más de 20 registros con logos de alta resolución (> 10 MB acumulados) sin errores de cuota.
- **SC-003**: El 100% de los casos de prueba de validación matemática CBU/CVU (válidos e inválidos en bloque 1 o bloque 2), polaridad invertida y Quiet Zone dinámica (≥ 4 módulos reales para distintas versiones de QR) producen resultados exactos conforme a la especificación oficial.
- **SC-004**: El verificador óptico automatizado confirma legibilidad positiva en el 100% de los códigos QR generados con contraste conforme y detecta el 100% de los casos forzados a contraste ilegible (ej. blanco sobre blanco) sin congelar la respuesta de la interfaz.
- **SC-005**: La exportación SVG con Preset + Marco CTA + Icono local embebido genera un archivo vectorial autocontenido con 0 referencias a URLs externas, y los 3 modos de exportación PDF vectorial (individual en mm, cartel A5/A4 y stickers A4) descargan documentos no vacíos con proporciones físicas exactas.
- **SC-006**: El Modo Lote procesa y empaqueta un lote de 50 códigos QR desde CSV en un archivo `.zip` descargable manteniendo la interfaz interactiva durante todo el proceso y saneando el 100% de nombres o celdas con vectores de inyección CSV/path traversal.
- **SC-007**: La aplicación supera todas las compuertas de calidad visual y operativa en producción: 0 errores de consola, 0 peticiones de red fallidas, 0 dependencias externas en runtime, 0 scroll horizontal en `1440×900` y `390×844`, contraste ≥ 4.5:1 y objetivos táctiles ≥ 48×48 px en ambos temas (oscuro y claro).
- **SC-008**: Una vez cargada en línea, la aplicación opera al 100% sin conexión a internet (generación, verificación óptica, historial, lote y exportación) con el mismo comportamiento funcional.

## Assumptions

- El público objetivo utiliza navegadores modernos Evergreen (Chrome, Edge, Firefox, Safari) en escritorio y dispositivos móviles con soporte de cámara opcional y almacenamiento local persistente.
- La publicación final se sirve bajo el subdirectorio `/generadorqr/` en GitHub Pages (`https://sebasrs79.github.io/generadorqr/`), por lo que todas las rutas de recursos internos son relativas y los metadatos sociales (Open Graph / Twitter Cards) usan URLs absolutas a dicho dominio.
- El límite preventivo de tamaño para un archivo de logo individual se fija en 5 MB y para un lote CSV en 500 ítems recomendados por sesión para garantizar estabilidad de memoria en dispositivos móviles.
- El idioma principal de la interfaz, mensajes de validación y reportes de diagnóstico es español, preservando intactos los identificadores técnicos normativos (`ISO/IEC 18004`, `ISA-101`, `WCAG`, `CBU/CVU`, `vCard 3.0`, `window.QRToolEngine`).
- No existe requisito de cuentas de usuario, sincronización en la nube ni analítica remota; toda portabilidad entre dispositivos se resuelve mediante exportación/importación manual de archivos `.json`.
