# Documento de Diseño: Patitas en Casa

Cubre los requisitos de `requirements.md`. Las convenciones proceden de `.kiro/steering/01`, `02` y `03`.

## 1. Stack y decisiones

| Decisión | Elección | Motivo |
|---|---|---|
| Framework | React 18 + Vite + TypeScript | Recomendado por steering 01; tipado de modelos fiscales |
| Estilos | CSS moderno con variables (sin Tailwind) | Temas (alto contraste, tamaño de texto) con variables CSS y `@media print` sencillos |
| Navegación | Estado de vista simple o `react-router` con rutas hash | Sin servidor; recarga segura en hospedaje estático |
| Persistencia | `localStorage` mediante `storageService` | Sin backend (steering 01) |
| Pruebas | Vitest (servicios) y Testing Library (componentes clave) | La lógica fiscal debe tener pruebas |
| Importes | Enteros en céntimos en cálculos | Evita errores de coma flotante |

## 2. Estructura de carpetas

```
public/data/datos-sinteticos.json
src/
  models/        entidad.ts, donante.ts, donacion.ts, certificado.ts, consentimiento.ts
  services/
    storageService.ts        carga inicial, lectura/escritura, restaurar demo
    validacionService.ts     NIF/NIE/CIF, importes, fechas
    donacionService.ts       agregados por ejercicio, filtros, anonimización
    certificadoService.ts    generación, código único, importe en letra
    irpfService.ts           cálculo de deducción y recurrencia
    modelo182Service.ts      construcción y serialización CSV
    consentimientoService.ts registro de consentimiento y versión de política
    portabilidadService.ts   exportación JSON del donante
    vozService.ts            envoltorio de speechSynthesis
    preferenciasService.ts   contraste y tamaño de texto
  components/    BarraAccesibilidad, Modal, CampoFormulario, TablaResponsive, NifEnmascarado, Certificado...
  views/         FichaEntidad, Donantes, AltaDonante, FichaDonante, Donaciones, CertificadoIndividual,
                 CertificadoAnual, Historico, SimuladorIrpf, ExportadorModelo182
  legal/         avisoLegal.ts, politicaPrivacidad.ts, VERSION_POLITICA
  styles/        base.css, tema-alto-contraste.css, impresion.css
  App.tsx, main.tsx
```

Regla de dependencias: `views` y `components` llaman a `services`; los `services` solo conocen `models`. Ningún servicio importa React ni accede al DOM, salvo `vozService` y `storageService`, que son adaptadores.

## 3. Modelos (`models/`)

```ts
type TipoPersona = 'fisica' | 'juridica';
type MedioPago = 'transferencia' | 'tarjeta' | 'bizum' | 'domiciliacion' | 'efectivo';
type Periodicidad = 'mensual' | 'trimestral' | 'anual';

interface Entidad {
  denominacion: string;
  nif: string;
  domicilioFiscal: string;
  acogidaLey49: boolean;           // art. 16 Ley 49/2002
}

interface Consentimiento {
  aceptado: true;
  fechaHora: string;               // ISO 8601
  versionPolitica: string;         // p. ej. "1.0-prototipo"
}

interface Donante {
  id: string;
  tipo: TipoPersona;
  nombre: string;                  // nombre y apellidos o razón social
  nif: string;
  domicilioFiscal: string;
  email?: string;
  consentimiento: Consentimiento;
}

interface Donacion {
  id: string;
  donanteId: string | null;        // null si se ha anonimizado
  fecha: string;                   // AAAA-MM-DD
  importeCentimos: number;
  medioPago: MedioPago;
  periodica: boolean;
  periodicidad?: Periodicidad;
  anonimizada: boolean;
}

interface CertificadoEmitido {
  codigo: string;                  // CERT-AAAA-NNNNNN
  tipo: 'individual' | 'anual';
  donanteId: string;
  donacionIds: string[];
  ejercicio: number;
  fechaExpedicion: string;
}

interface EstadoApp {
  version: number;                 // para migraciones
  entidad: Entidad;
  donantes: Donante[];
  donaciones: Donacion[];
  certificados: CertificadoEmitido[];
}
```

El ejercicio no se guarda: se obtiene de `fecha` (`Number(fecha.slice(0, 4))`).

## 4. Servicios

### 4.1 `storageService`
- Clave única `patitas.estado.v1`.
- `cargarEstado()`: si no existe o el JSON está corrupto, hace `fetch('/data/datos-sinteticos.json')`, guarda el resultado y lo devuelve. Si el `fetch` falla, devuelve un estado vacío y la interfaz muestra un mensaje.
- `guardarEstado(estado)` y `restaurarDatosDemo()`. La vista pide confirmación antes de restaurar.
- Cualquier cambio de datos pasa por este servicio.

### 4.2 `validacionService`
- `validarNifNie(valor)`: módulo 23 con `TRWAGMYFPDXBNJZSQVHLCKE`. NIE: X=0, Y=1, Z=2.
- `validarCif(valor)`: letra inicial en `ABCDEFGHJNPQRSUVW` + 7 dígitos + control.
- `NIF_SINTETICOS = ['00000001R','00000002W','B00000003','G00000001']`: se aceptan sin comprobar el control. El control real de `B00000003` y `G00000001` no es correcto (el CIF `B0000000` tendría control `0`), por lo que es una excepción documentada.
- Devuelve `{ valido: boolean, motivo?: 'formato' | 'control' }`.
- `validarImporte`, `validarFechaNoFutura`.

### 4.3 `irpfService` (Fase 3)

```ts
interface ResultadoDeduccion {
  baseCentimos: number;        // min(importe, 25000)
  excesoCentimos: number;
  porcentajeExceso: 0.40 | 0.45;
  recurrente: boolean;
  deduccionBaseCentimos: number;
  deduccionExcesoCentimos: number;
  deduccionTotalCentimos: number;
  explicacion: string;
}
function importeAnual(donaciones, donanteId, ejercicio): number
function esRecurrente(donaciones, donanteId, ejercicio): boolean
function calcularDeduccion(importeCentimos, recurrente): ResultadoDeduccion
```

`esRecurrente` es verdadero si `a2 > 0`, `a1 > 0`, `a2 <= a1 <= a0`, donde `a0`, `a1`, `a2` son los importes anuales de los ejercicios N, N-1 y N-2. Implementa el criterio de steering 03 («igual o superior en cada uno al del ejercicio anterior»). El redondeo es `Math.round` sobre céntimos.

Casos de prueba obligatorios:

| Caso | N-2 | N-1 | N | Recurrente | Deducción |
|---|---|---|---|---|---|
| Elena 2026 | 300 | 300 | 400 | Sí | 200,00 + 67,50 = **267,50 €** |
| Carlos 2026 | 500 | 200 | 400 | No | 200,00 + 60,00 = **260,00 €** |
| 250 € exactos | cualquiera | cualquiera | 250 | No aplica | 200,00 € |
| 100 € | cualquiera | cualquiera | 100 | No aplica | 80,00 € |
| Sin histórico | 0 | 0 | 400 | No | 260,00 € |
| Ejercicio 2025 de Elena | (sin 2023) | 300 | 300 | No (falta N-2) | 200 + 50 × 40 % = 220,00 € |

### 4.4 `certificadoService`
- `generarCertificadoIndividual(estado, donacionId)` y `generarCertificadoAnual(estado, donanteId, ejercicio)`. Ambos devuelven un objeto `Certificado` con todo el contenido ya resuelto (entidad, donante, líneas, total, textos legales, código, fecha).
- Rechazan si `!entidad.acogidaLey49`, si la donación está anonimizada o si no hay donaciones.
- `codigo`: `CERT-{ejercicio}-{secuencia 6 dígitos}`; la secuencia sale de un contador persistido. Si ya existe un `CertificadoEmitido` para la misma donación o para el mismo donante y ejercicio, se reutiliza el código.
- `importeEnLetra(céntimos)`: «cuatrocientos euros con cincuenta céntimos».
- Las dos cláusulas obligatorias son constantes literales en `legal/clausulas.ts`, con pruebas que comparan el texto exacto de steering 03.

### 4.5 `modelo182Service` (Fase 3)
- `construirRegistros(estado, ejercicio)`: agrupa por donante (excluye anonimizadas), calcula importe anual, porcentaje aplicable (`80/40`, `80/45` o `80` si el importe no supera 250 €, solo personas físicas; las jurídicas dejan el porcentaje vacío) y recurrencia.
- `serializarCsv(registros)`: separador `;`, saltos `\r\n`, BOM UTF-8, coma decimal, comillas dobles escapadas y neutralización de fórmulas (prefijo `'` si el valor empieza por `= + - @`).
- Columnas: `NIF_ENTIDAD;EJERCICIO;NIF_DONANTE;NOMBRE_RAZON_SOCIAL;NATURALEZA;CLAVE;IMPORTE;PORCENTAJE_DEDUCCION;RECURRENTE;EN_ESPECIE`.
- Descarga con `Blob` y `URL.createObjectURL`, liberada con `revokeObjectURL`.
- Aviso permanente: el CSV es un formato de apoyo, no el fichero oficial de la AEAT.

### 4.6 `consentimientoService`
- `crearConsentimiento(versionPolitica)` devuelve `{ aceptado: true, fechaHora: new Date().toISOString(), versionPolitica }`. Lanza error si la casilla no estaba marcada.

### 4.7 `portabilidadService`
- `exportarDatosDonante(estado, donanteId)`: JSON con donante, consentimiento y donaciones. Se descarga como `datos-donante-{id}.json`.
- `eliminarDonante(estado, donanteId)`: borra el donante y los certificados asociados, y marca sus donaciones con `donanteId = null` y `anonimizada = true`.

### 4.8 `vozService`
- `leer(texto)`: cancela cualquier lectura previa, crea `SpeechSynthesisUtterance` con `lang = 'es-ES'` y, si existe, elige una voz cuyo `lang` empiece por `es-ES`.
- `detener()` y `soportado()`.
- Las cifras se leen desde un texto plano construido por `certificadoService.textoParaLectura(certificado)` (importe en letra, fecha en formato largo), no desde el DOM.

### 4.9 `preferenciasService`
- Persiste `{ altoContraste: boolean, escalaTexto: 100 | 125 | 150 }` en `patitas.preferencias`. Aplica `data-contraste="alto"` y `data-escala="125"` en `<html>`.

## 5. Interfaz

### 5.1 Estructura de página (todas las vistas)

```html
<html lang="es">
<body>
  <a class="skip-link" href="#contenido-principal">Saltar al contenido principal</a>
  <div role="region" aria-label="Opciones de accesibilidad" class="barra-accesibilidad">…</div>
  <header>logo (alt) + nombre</header>
  <nav aria-label="Navegación principal">…</nav>
  <main id="contenido-principal"><h1>…</h1>…</main>
  <footer>Aviso Legal · Política de Privacidad · Restaurar datos demo</footer>
</body>
```

Cada vista tiene un único `<h1>`. Al cambiar de vista se mueve el foco al `<h1>` (`tabIndex={-1}`) y se actualiza `document.title`.

### 5.2 Barra de accesibilidad (`BarraAccesibilidad`)
- Tres `<button>`: «Alto contraste» (`aria-pressed`), «Texto: 100 % / 125 % / 150 %» (cicla y anuncia el nivel en una región `aria-live="polite"`) y «Leer certificado en voz alta» (alterna con «Detener lectura»).
- «Leer certificado» está activo solo si hay un certificado en pantalla y `speechSynthesis` existe. Si no, está deshabilitado y un texto visible explica el motivo.
- El contenedor puede pasar a varias líneas en 320 px (`flex-wrap`).

### 5.3 Temas y CSS
- Variables en `:root`: colores (texto `#1a1a1a` sobre `#ffffff`, acento `#0b5394`, error `#b00020`, todos ≥ 4.5:1), `--escala-texto`.
- `html[data-escala="125"] { font-size: 125% }`, `150` análogo. Todo el dimensionado en `rem`.
- `html[data-contraste="alto"]`: fondo `#000`, texto `#fff`, enlaces `#ffff00`, bordes de 2 px en `#fff`, foco `#ffff00` (3 px, offset 2 px).
- `:focus-visible { outline: 3px solid #005fcc; outline-offset: 2px; }`.
- `button, a, input, select { min-height: 44px; min-width: 44px; }`.
- `@media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important; } }`.
- Mobile-first con `grid` y `flex`. A partir de 640 px las tablas pasan a `table`. Por debajo, cada fila es una tarjeta y cada celda muestra `data-label` con `::before`. El `<table>` conserva su semántica con `role` explícito si se usa `display: block`.
- Sin `overflow-x: hidden`. Se usan `min-width: 0`, `overflow-wrap: anywhere` y `max-width: 100%` en elementos con contenido largo.

### 5.4 Modales legales (`Modal`)
- `<div role="dialog" aria-modal="true" aria-labelledby="titulo-modal">` con fondo atenuado, foco inicial en el título, foco atrapado con `Tab`/`Shift+Tab`, cierre con `Esc`, botón «Cerrar» y clic en el fondo. Devuelve el foco al disparador. Bloquea el scroll del `<body>` mientras está abierto.
- Se abre desde botones `<button>` del footer.

#### Contenido: Aviso Legal (`legal/avisoLegal.ts`)
Encabezado con aviso destacado: «Texto orientativo generado para este prototipo. No constituye asesoramiento jurídico ni sustituye a un aviso legal real.»

1. **Titular del sitio**: Asociación Patitas en Casa (entidad ficticia), NIF `G00000001`, domicilio ficticio, correo `contacto@patitas-en-casa.example`.
2. **Objeto**: prototipo educativo para gestionar donativos y emitir certificados fiscales de ejemplo.
3. **Condiciones de uso**: uso con datos sintéticos; el usuario no debe introducir datos personales reales.
4. **Carácter de los certificados y simulaciones**: ilustrativos, sin validez fiscal ni jurídica hasta su revisión por la entidad real.
5. **Propiedad intelectual**: código y textos del prototipo del equipo de la hackatón; marcas de terceros pertenecen a sus titulares.
6. **Responsabilidad**: sin garantía de disponibilidad ni exactitud; no se responde de usos fuera del prototipo.
7. **Enlaces externos**: sin control sobre contenidos de terceros.
8. **Legislación y jurisdicción**: legislación española, con referencia a la Ley 34/2002 (LSSI-CE) y a la Ley 49/2002.

#### Contenido: Política de Privacidad (`legal/politicaPrivacidad.ts`)
Encabezado con el mismo aviso de carácter orientativo y la versión (`VERSION_POLITICA = '1.0-prototipo'`).

1. **Responsable del tratamiento**: Asociación Patitas en Casa (ficticia), NIF `G00000001`, contacto `privacidad@patitas-en-casa.example`.
2. **Datos tratados (minimización)**: nombre y apellidos o razón social, NIF/CIF, domicilio fiscal, importe, fecha y medio de pago de las donaciones, y email opcional solo si se solicita envío.
3. **Finalidad**: gestión de donativos y emisión del certificado fiscal conforme al art. 24 de la Ley 49/2002, y cumplimiento de la declaración informativa del Modelo 182 ante la AEAT.
4. **Base jurídica**: consentimiento expreso (art. 6.1.a RGPD) y obligación legal (art. 6.1.c RGPD) para la parte fiscal.
5. **Conservación**: durante la relación y, después, durante los plazos legales fiscales y de prescripción (orientativamente 4 años, ampliables); en este prototipo, hasta restaurar o borrar los datos del navegador.
6. **Destinatarios**: la AEAT, por obligación legal (Modelo 182). No hay cesiones a terceros ni transferencias internacionales. En el prototipo los datos no salen del navegador.
7. **Derechos**: acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, más retirada del consentimiento en cualquier momento. Cómo ejercerlos: desde la ficha del donante («Descargar mis datos» y «Eliminar registro») o escribiendo al contacto indicado. La supresión anonimiza las donaciones para conservar la contabilidad.
8. **Reclamaciones**: ante la Agencia Española de Protección de Datos (www.aepd.es).
9. **Medidas de seguridad**: enmascaramiento del NIF en listados, almacenamiento local y sin secretos en el código.
10. **Cambios**: la versión aceptada se guarda con cada consentimiento.

### 5.5 Vistas

| Vista | Fase | Contenido clave |
|---|---|---|
| `FichaEntidad` | 1 | Formulario con 4 campos, validación, confirmación `role="status"` |
| `Donantes` / `AltaDonante` | 1 | Listado con NIF enmascarado, capa informativa RGPD, checkbox desmarcado |
| `FichaDonante` | 1 | Datos, descarga JSON, eliminar con diálogo de confirmación |
| `Donaciones` | 1 | Formulario y listado (tabla/tarjetas) con enlace al certificado |
| `CertificadoIndividual` | 1 | `<article>` del certificado, botones Imprimir y Leer |
| `CertificadoAnual` | 2 | Selector de donante y ejercicio, tabla de donaciones, total |
| `Historico` | 2 | Filtros, resumen `aria-live`, listado |
| `SimuladorIrpf` | 3 | Formulario, desglose, aviso de simulación |
| `ExportadorModelo182` | 3 | Selector de ejercicio, vista previa, descarga |

### 5.6 NIF enmascarado (`NifEnmascarado`)
- Muestra `***4567*` (últimos 4 caracteres previos a la letra de control) y un `<button aria-pressed>` «Mostrar NIF» / «Ocultar NIF» con `aria-label` que incluye el nombre del donante. Al revelar, el NIF completo se anuncia con `aria-live="polite"`.
- En certificados se muestra completo y sin botón.

### 5.7 Formularios
- `CampoFormulario` renderiza `<label for>`, el control y un `<p id="error-x" role="alert">` si hay error, con `aria-invalid` y `aria-describedby`. Al enviar con errores, el foco va al primer campo inválido y un resumen de errores recibe el foco.

### 5.8 Certificado e impresión (`styles/impresion.css`)

```css
@page { size: A4; margin: 15mm; }
@media print {
  .skip-link, .barra-accesibilidad, header nav, footer, button, .no-imprimir { display: none !important; }
  html, body { background: #fff !important; color: #000 !important; font-size: 11pt; }
  .certificado { border: 1px solid #000; padding: 0; box-shadow: none; }
  .certificado section, .certificado tr { break-inside: avoid; }
  thead { display: table-header-group; }
  a[href]::after { content: none; }
}
```

El logotipo del certificado lleva `alt`. El orden de lectura del certificado es: título, código y fecha de expedición, entidad, donante, detalle económico, destino, cláusulas, firma.

## 6. Datos sintéticos (`public/data/datos-sinteticos.json`)

```json
{
  "version": 1,
  "entidad": {
    "denominacion": "Asociación Protectora Patitas en Casa",
    "nif": "G00000001",
    "domicilioFiscal": "Calle Ficticia 12, 28000 Madrid",
    "acogidaLey49": true
  },
  "donantes": [
    { "id": "d-001", "tipo": "fisica", "nombre": "Elena Gómez", "nif": "00000001R",
      "domicilioFiscal": "Calle Ejemplo 1, 28001 Madrid",
      "consentimiento": { "aceptado": true, "fechaHora": "2024-01-10T10:00:00.000Z", "versionPolitica": "1.0-prototipo" } },
    { "id": "d-002", "tipo": "fisica", "nombre": "Carlos Ruiz", "nif": "00000002W",
      "domicilioFiscal": "Avenida Demo 2, 08001 Barcelona",
      "consentimiento": { "aceptado": true, "fechaHora": "2024-02-05T09:30:00.000Z", "versionPolitica": "1.0-prototipo" } },
    { "id": "d-003", "tipo": "juridica", "nombre": "Tecnología Solidaria S.L.", "nif": "B00000003",
      "domicilioFiscal": "Polígono Ficticio 3, 46001 Valencia", "email": "info@tecnologia-solidaria.example",
      "consentimiento": { "aceptado": true, "fechaHora": "2024-03-01T12:00:00.000Z", "versionPolitica": "1.0-prototipo" } }
  ],
  "donaciones": [
    { "id": "don-001", "donanteId": "d-001", "fecha": "2024-03-15", "importeCentimos": 30000, "medioPago": "transferencia", "periodica": false, "anonimizada": false },
    { "id": "don-002", "donanteId": "d-001", "fecha": "2025-03-14", "importeCentimos": 30000, "medioPago": "transferencia", "periodica": false, "anonimizada": false },
    { "id": "don-003", "donanteId": "d-001", "fecha": "2026-03-13", "importeCentimos": 40000, "medioPago": "tarjeta", "periodica": false, "anonimizada": false },
    { "id": "don-004", "donanteId": "d-002", "fecha": "2024-05-20", "importeCentimos": 50000, "medioPago": "bizum", "periodica": false, "anonimizada": false },
    { "id": "don-005", "donanteId": "d-002", "fecha": "2025-05-19", "importeCentimos": 20000, "medioPago": "tarjeta", "periodica": false, "anonimizada": false },
    { "id": "don-006", "donanteId": "d-002", "fecha": "2026-05-18", "importeCentimos": 40000, "medioPago": "transferencia", "periodica": false, "anonimizada": false },
    { "id": "don-007", "donanteId": "d-003", "fecha": "2024-06-10", "importeCentimos": 100000, "medioPago": "transferencia", "periodica": false, "anonimizada": false },
    { "id": "don-008", "donanteId": "d-003", "fecha": "2025-06-09", "importeCentimos": 150000, "medioPago": "transferencia", "periodica": true, "periodicidad": "anual", "anonimizada": false },
    { "id": "don-009", "donanteId": "d-003", "fecha": "2026-06-08", "importeCentimos": 200000, "medioPago": "transferencia", "periodica": true, "periodicidad": "anual", "anonimizada": false }
  ],
  "certificados": []
}
```

Importes anuales demo: Elena 300/300/400, Carlos 500/200/400, Tecnología Solidaria 1.000/1.500/2.000 €. Las fechas de 2026 están en el pasado respecto a la fecha del prototipo; si la fecha del sistema fuese anterior, la validación de «fecha no futura» solo se aplica a las altas manuales, no a la carga demo.

Se añade una prueba automática que carga el JSON y verifica los tres perfiles, los tres ejercicios y que todos los NIF están en `NIF_SINTETICOS`.

## 7. Propiedades de corrección (para pruebas)

1. Para cualquier importe, `deduccionTotal = base × 0,80 + exceso × (0,40 | 0,45)` y es no decreciente respecto al importe.
2. `esRecurrente` es falso si falta cualquiera de los dos ejercicios previos.
3. El CSV nunca contiene donaciones anonimizadas ni celdas con prefijo de fórmula sin neutralizar.
4. Todo certificado contiene literalmente las dos cláusulas obligatorias, el código y la fecha de expedición.
5. Emitir dos veces el certificado de la misma donación devuelve el mismo código.
6. Tras `eliminarDonante`, ningún dato personal del donante permanece en `localStorage`.
7. En cualquier listado, el NIF no aparece completo en el DOM mientras no se pulse «Mostrar».

## 8. Plan de verificación de accesibilidad y responsive

- Navegación solo con teclado de todos los flujos y modales.
- Comprobación de contraste en tema normal y alto contraste.
- Zoom del navegador al 200 % y anchos de 320, 640 y 1280 px sin desplazamiento horizontal.
- Revisión con lector de pantalla de formularios, errores, modales y resultados `aria-live`.
- Axe/Lighthouse sin errores críticos.
- Vista previa de impresión de certificados individual y anual.

## 9. Gestión de riesgos

| Riesgo | Mitigación |
|---|---|
| `speechSynthesis` sin voz `es-ES` en el equipo del jurado | Se usa `lang = 'es-ES'` aunque no haya voz concreta; mensaje visible si no hay soporte |
| Fórmula de recurrencia ambigua | Un único `esRecurrente` con pruebas con los perfiles demo; la regla de steering 03 se documenta en pantalla |
| CIF sintéticos no validan el control | Lista explícita `NIF_SINTETICOS` |
| El CSV se confunde con el fichero oficial | Aviso visible en el exportador |
| Datos corruptos en `localStorage` | Reinicio desde el JSON y botón «Restaurar datos demo» |
