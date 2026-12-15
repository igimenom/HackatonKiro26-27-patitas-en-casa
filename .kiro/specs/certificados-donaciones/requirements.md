# Documento de Requisitos: Patitas en Casa, gestor de donaciones y certificados fiscales

## Introducción

Aplicación web (prototipo de hackathon) para que una ONG de protección animal gestione su ficha de entidad, dé de alta donantes con consentimiento RGPD, registre donaciones dinerarias y emita certificados conforme al artículo 24 de la Ley 49/2002. Incluye un simulador de deducción IRPF y un exportador CSV para el Modelo 182 de la AEAT.

Todo el código, los textos de interfaz y los comentarios están en español de España. Los datos son exclusivamente sintéticos. La persistencia es local (`localStorage`) y no hay backend.

Normas aplicables (de `.kiro/steering/`): `01-arquitectura-y-codigo.md`, `02-accesibilidad-y-ui.md`, `03-normativa-fiscal-y-rgpd.md`.

## Glosario

- **Entidad**: la ONG beneficiaria del mecenazgo y emisora de certificados.
- **Donante**: persona física o jurídica que realiza donaciones a la Entidad.
- **Ejercicio**: año natural fiscal de la donación (2024, 2025, 2026).
- **Recurrencia**: condición que eleva al 45 % la deducción del exceso sobre 250 € (ver R-F3-01).
- **Certificado**: documento imprimible con los datos exigidos por el art. 24 de la Ley 49/2002.
- **Datos demo**: contenido de `/data/datos-sinteticos.json`.

## Fases de entrega

| Fase | Nombre | Prioridad | Contenido |
|---|---|---|---|
| 1 | Núcleo obligatorio | Crítica | Ficha de la Entidad, alta de donantes con RGPD, registro de donaciones, certificado individual imprimible |
| 2 | Mejoras | Alta | Certificado anual agrupado, estilos de impresión/PDF, donaciones periódicas, histórico filtrable |
| 3 | Desafío | Media | Simulador IRPF y CSV Modelo 182 |

Los requisitos transversales (T-xx) se implementan desde la Fase 1 y se verifican en cada fase. Cada fase debe quedar funcional y demostrable antes de empezar la siguiente.

---

## Requisitos transversales (aplican a todas las fases)

### T-01. Datos sintéticos precargados

**Historia de usuario:** Como miembro del jurado, quiero encontrar la aplicación con datos de ejemplo ya cargados, para probar cada funcionalidad sin teclear nada.

**Criterios de aceptación**
1. Si `localStorage` está vacío, el sistema carga `/data/datos-sinteticos.json` mediante `storageService` al arrancar.
2. El fichero incluye donaciones de los ejercicios 2024, 2025 y 2026.
3. El fichero incluye los tres perfiles de prueba:
   - **Donante Recurrente**: Elena Gómez, NIF `00000001R`, con 300 € (2024), 300 € (2025) y 400 € (2026).
   - **Donante No Recurrente**: Carlos Ruiz, NIF `00000002W`, con 500 € (2024), 200 € (2025) y 400 € (2026).
   - **Persona Jurídica**: Tecnología Solidaria S.L., NIF `B00000003`, con donaciones en los tres ejercicios.
4. La Entidad demo usa el NIF ficticio `G00000001`.
5. Un botón «Restaurar datos demo» pide confirmación y sustituye el contenido de `localStorage` por el de los datos demo.
6. Ningún dato del fichero corresponde a una persona o entidad real. Los NIF son ficticios.

### T-02. Barra de accesibilidad WCAG 2.1 AA

**Historia de usuario:** Como persona con baja visión o dificultades de lectura, quiero ajustar la interfaz y escuchar el certificado, para usar la aplicación con autonomía.

**Criterios de aceptación**
1. Una barra de utilidades visible en todas las vistas, antes del `<header>` y tras el enlace de salto, contiene:
   - Botón toggle de **Alto contraste** (fondo negro y texto blanco puros, bordes marcados) con `aria-pressed`.
   - Botón toggle de **Texto ampliado** con niveles 100 %, 125 % y 150 % y `aria-pressed` o estado anunciado.
   - Botón de **Lectura en voz alta** del certificado mediante `window.speechSynthesis` con `lang = "es-ES"`, con opción de detener la lectura.
2. Las preferencias de contraste y tamaño se guardan en `localStorage` y se restauran al recargar.
3. Todos los elementos interactivos muestran en `:focus-visible` `outline: 3px solid #005fcc; outline-offset: 2px;` (con alternativa de alto contraste en modo oscuro).
4. Si el navegador no soporta `speechSynthesis`, el botón de lectura queda deshabilitado y se explica el motivo con texto visible.
5. La interfaz funciona con zoom del navegador al 200 % sin pérdida de contenido ni desplazamiento horizontal.
6. Con `prefers-reduced-motion: reduce` se desactivan transiciones y animaciones.
7. La página declara `<html lang="es">`, incluye enlace de salto «Saltar al contenido principal» visible al recibir foco, y los landmarks `<header>`, `<nav aria-label="Navegación principal">`, `<main id="contenido-principal">` y `<footer>`. Hay un único `<h1>` por pantalla y no se saltan niveles de encabezado.
8. Ratio de contraste mínimo de 4.5:1 en texto normal y 3:1 en texto grande y bordes de campos.
9. Botones y enlaces miden al menos 44 × 44 px.

### T-03. Aviso Legal y Política de Privacidad accesibles

**Historia de usuario:** Como donante, quiero consultar en todo momento el aviso legal y la política de privacidad, para saber quién trata mis datos y con qué fin.

**Criterios de aceptación**
1. El `<footer>` muestra de forma permanente los botones o enlaces «Aviso Legal» y «Política de Privacidad».
2. Cada uno abre un modal accesible (`role="dialog"`, `aria-modal="true"`, `aria-labelledby`), con foco atrapado, cierre con la tecla `Esc` y con botón «Cerrar», y devolución del foco al elemento que lo abrió.
3. Los textos indican de forma explícita y visible que son **orientativos y generados para este prototipo** y que no constituyen asesoramiento jurídico.
4. La Política de Privacidad detalla: responsable del tratamiento, finalidad (gestión de donativos y emisión de certificado fiscal según Ley 49/2002 y Modelo 182), base jurídica, datos tratados, plazos de conservación, destinatarios (AEAT), derechos RGPD (acceso, rectificación, supresión, oposición, limitación, portabilidad) y vía de reclamación ante la AEPD.
5. El Aviso Legal detalla: titular, datos de contacto ficticios, objeto, condiciones de uso, propiedad intelectual, exención de responsabilidad y legislación aplicable.
6. La versión de la política (`VERSION_POLITICA`) se muestra en el texto y es la que se guarda en el consentimiento del donante.

### T-04. Arquitectura y calidad

**Criterios de aceptación**
1. Código separado en `models/`, `services/` y `components/`/`views/`. La lógica fiscal (IRPF, validación de NIF/CIF, CSV, consentimientos) no depende de la interfaz.
2. Los servicios tienen pruebas unitarias.
3. Sin `console.log` de depuración, sin código muerto y sin secretos en el código.
4. Diseño responsive mobile-first desde 320 px, sin desplazamiento horizontal. Por debajo de 640 px las tablas se muestran como tarjetas apiladas con etiqueta visible por campo.
5. En listados, el NIF aparece enmascarado (`***4567*`) y se puede revelar con un botón accesible. En certificados aparece completo.
6. Los campos tienen `<label for>` visible. Los errores se vinculan con `aria-describedby` y se anuncian con `role="alert"`.

---

## FASE 1: Núcleo obligatorio (Prioridad Crítica)

### R-F1-01. Ficha editable de la ONG

**Historia de usuario:** Como administrador de la ONG, quiero editar los datos de mi entidad, para que aparezcan correctamente en cada certificado.

**Criterios de aceptación**
1. Formulario con: denominación social, NIF, domicilio fiscal y casilla «Entidad acogida a la Ley 49/2002 (art. 16)».
2. Todos los campos son obligatorios salvo indicación contraria. El NIF se valida según R-F1-06.
3. Al guardar, los datos se persisten y se muestra un mensaje de confirmación anunciado con `role="status"`.
4. Si la casilla de acogimiento está desmarcada, el sistema bloquea la emisión de certificados y explica el motivo.
5. Los errores se muestran junto al campo, con `aria-describedby` y `role="alert"`.

### R-F1-02. Alta de donantes con consentimiento RGPD

**Historia de usuario:** Como administrador, quiero dar de alta donantes registrando su consentimiento, para cumplir el RGPD.

**Criterios de aceptación**
1. Formulario con: tipo (persona física o jurídica), nombre y apellidos o razón social, NIF/CIF, domicilio fiscal y email (opcional, solo si se desea envío).
2. No se solicitan otros datos personales (minimización).
3. Antes del botón de envío se muestra una capa informativa básica con responsable, finalidad (gestión de donativos y emisión de certificado fiscal, Modelo 182), derechos y enlace a la Política de Privacidad.
4. La casilla de consentimiento expreso aparece **desmarcada por defecto**. Sin marcarla, el alta se rechaza con un mensaje de error accesible.
5. Al guardar se registran el timestamp ISO 8601 del consentimiento y la versión de la política aceptada.
6. Se rechaza un NIF/CIF duplicado.
7. En el listado de donantes el NIF aparece enmascarado y puede revelarse con un botón accesible.

### R-F1-03. Registro de donaciones dinerarias

**Historia de usuario:** Como administrador, quiero registrar donaciones con fecha, importe y medio de pago, para disponer de la base de los certificados.

**Criterios de aceptación**
1. Formulario con: donante (selector), fecha de recepción, importe en euros y medio de pago (transferencia, tarjeta, Bizum, domiciliación, efectivo).
2. El importe debe ser mayor que 0, con un máximo de 2 decimales. Se rechaza una fecha futura.
3. Solo se admiten donaciones dinerarias. No se ofrecen donaciones en especie.
4. Si el pago es en efectivo, se muestra un aviso informativo sobre las limitaciones legales del efectivo. No se bloquea el registro.
5. El ejercicio se deriva de la fecha.
6. Cada donación recibe un identificador único.
7. El listado de donaciones se muestra como tabla en pantallas anchas y como tarjetas por debajo de 640 px.

### R-F1-04. Vista de Certificado Individual imprimible

**Historia de usuario:** Como donante, quiero un certificado de cada donación conforme al art. 24 de la Ley 49/2002, para presentarlo ante la Administración.

**Criterios de aceptación**
1. El certificado muestra los datos de la Entidad (denominación, NIF, domicilio fiscal) y del donante (nombre o razón social, NIF completo, domicilio fiscal).
2. Incluye literalmente la **cláusula de acogimiento**: «La entidad certificante declara expresamente que se encuentra incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.»
3. Incluye fecha exacta de recepción, importe en cifras (formato moneda es-ES) y en letra, y medio de pago.
4. Incluye literalmente la **cláusula de irrevocabilidad**: «Se hace constar el carácter irrevocable de la donación efectuada, sin perjuicio de lo establecido en las normas imperativas civiles que regulan la revocación de donaciones.»
5. Indica que el donativo se destina al cumplimiento de los fines estatutarios de interés general de la Entidad.
6. Incluye código único de certificado (formato `CERT-AAAA-NNNNNN`) y fecha de expedición.
7. Un botón «Imprimir» invoca `window.print()`. Con `@media print` se ocultan barra de accesibilidad, navegación, footer y botones.
8. El botón «Leer certificado en voz alta» (T-02) lee el contenido del certificado.
9. Los certificados se generan solo si la Entidad está acogida a la Ley 49/2002 (R-F1-01.4).
10. El código de un certificado ya emitido para una donación es estable: no cambia al volver a abrirlo.

### R-F1-05. Derechos del donante (ARCO y portabilidad)

**Historia de usuario:** Como donante, quiero descargar mis datos o pedir su supresión, para ejercer mis derechos RGPD.

**Criterios de aceptación**
1. La ficha del donante ofrece «Descargar mis datos (JSON)» con datos personales, consentimiento y donaciones.
2. La ficha ofrece «Eliminar registro» con confirmación accesible. Al eliminar se borran los datos personales y las donaciones se conservan anonimizadas (sin nombre, NIF ni domicilio) para la contabilidad.
3. Tras la anonimización no se pueden emitir certificados de esas donaciones.

### R-F1-06. Validación de NIF/CIF

**Criterios de aceptación**
1. Se valida el formato y la letra de control del NIF/NIE de personas físicas (módulo 23).
2. Se valida el formato de CIF de personas jurídicas (letra inicial válida + 7 dígitos + control).
3. Los NIF ficticios de los datos demo (`00000001R`, `00000002W`, `B00000003`, `G00000001`) se aceptan mediante una lista explícita de excepciones sintéticas, porque `B00000003` y `G00000001` no cumplen el dígito de control real del CIF.
4. Los mensajes de error indican qué falla (formato o control).

---

## FASE 2: Mejoras (Prioridad Alta)

### R-F2-01. Certificado anual agrupado por donante y ejercicio

**Historia de usuario:** Como donante, quiero un único certificado anual con todas mis donaciones del ejercicio, para presentarlo en mi declaración.

**Criterios de aceptación**
1. El usuario elige donante y ejercicio y obtiene un certificado con las mismas cláusulas y datos que R-F1-04.
2. Lista cada donación (fecha, importe, medio de pago) y el total del ejercicio, en cifras y en letra.
3. Si no hay donaciones en el ejercicio, se informa y no se genera certificado.
4. El código único incluye donante y ejercicio, y es estable (`CERT-AAAA-NNNNNN`).
5. Imprimible y legible en voz alta como el individual.
6. Indica las donaciones periódicas con una marca textual visible.

### R-F2-02. Estilos `@media print` para PDF limpio

**Historia de usuario:** Como usuario, quiero exportar el certificado a PDF desde el diálogo de impresión sin elementos sobrantes.

**Criterios de aceptación**
1. En impresión se ocultan: barra de accesibilidad, `<nav>`, botones, footer interactivo y enlaces de salto.
2. Fuente legible, texto negro sobre fondo blanco, márgenes `@page` de al menos 15 mm y formato A4.
3. Se evitan saltos de página dentro de bloques del certificado (`break-inside: avoid`), y la tabla de donaciones repite su cabecera.
4. Las URL de los enlaces no se imprimen.
5. El modo alto contraste no altera la salida impresa.
6. El pie del certificado conserva el código único y la fecha de expedición.

### R-F2-03. Marcación de donaciones periódicas

**Historia de usuario:** Como administrador, quiero marcar una donación como periódica, para distinguir las aportaciones recurrentes.

**Criterios de aceptación**
1. El formulario de donación tiene un checkbox «Donación periódica» y un campo de periodicidad (mensual, trimestral, anual) cuando está marcado.
2. La marca se muestra en listados y certificados.
3. La marca de periodicidad es informativa y **no** determina la recurrencia fiscal del IRPF, que se calcula solo con los importes anuales (R-F3-01).
4. Se puede editar la marca de una donación existente sin cambiar el código de certificados ya emitidos.

### R-F2-04. Histórico filtrable por donante

**Historia de usuario:** Como administrador, quiero filtrar el histórico de donaciones, para localizar aportaciones concretas.

**Criterios de aceptación**
1. Filtros accesibles, con `<label>` visible, por donante, ejercicio, rango de fechas, medio de pago y periódicas sí/no.
2. El resultado muestra el número de donaciones y el total en euros, anunciados con `aria-live="polite"`.
3. «Limpiar filtros» restablece la vista completa.
4. Sin resultados se muestra un mensaje explícito.
5. Desde una fila se puede abrir el certificado individual.

---

## FASE 3: Desafío (Prioridad Media)

### R-F3-01. Simulador interactivo de deducción IRPF

**Historia de usuario:** Como donante persona física, quiero simular cuánto me deduzco, para conocer el beneficio fiscal de mi donación.

**Criterios de aceptación**
1. Entradas: donante (o importe libre) y ejercicio. Salida en tiempo real, sin recargar.
2. Los primeros 250 € se deducen al **80 %**.
3. El exceso sobre 250 € se deduce al **40 %** con carácter general.
4. El exceso se deduce al **45 %** si hay **recurrencia**: en cada uno de los 2 ejercicios inmediatamente anteriores el donante donó a la Entidad un importe mayor que 0 e igual o superior al del ejercicio previo, es decir, `importe(N-2) <= importe(N-1) <= importe(N)`. Los importes anuales son la suma de las donaciones del ejercicio.
5. Se muestra desglose: base al 80 %, exceso, porcentaje aplicado, deducción total y si hay recurrencia con la explicación del motivo.
6. Resultados verificables con los datos demo:
   - Elena Gómez, 2026 (400 €): 250 × 80 % + 150 × 45 % = 200 + 67,50 = **267,50 €** (recurrente).
   - Carlos Ruiz, 2026 (400 €): 250 × 80 % + 150 × 40 % = 200 + 60 = **260,00 €** (no recurrente, porque 500 > 200).
7. Si el donante es persona jurídica, el simulador informa de que está pensado para personas físicas (IRPF) y no calcula.
8. Los resultados son orientativos y así se indica en pantalla. Se incluye el texto «Simulación sin validez fiscal».
9. El resultado se anuncia con `aria-live="polite"` y el formulario cumple T-02 y T-04.
10. Si el importe es 250 € o menos, solo se aplica el 80 % y no se evalúa recurrencia.

### R-F3-02. Exportador CSV para el Modelo 182

**Historia de usuario:** Como administrador, quiero exportar un CSV con las donaciones de un ejercicio, para preparar la declaración informativa del Modelo 182.

**Criterios de aceptación**
1. El usuario elige el ejercicio y descarga `modelo182-AAAA.csv`.
2. Una fila por donante con donaciones en el ejercicio. Columnas: NIF de la Entidad, ejercicio, NIF del donante, nombre o razón social, naturaleza (F persona física, J persona jurídica), clave de donativo (`A`), importe anual, porcentaje de deducción aplicable, indicador de recurrencia (`1`/`0`) y marca de donativo en especie (siempre `0`).
3. Separador `;`, codificación UTF-8 con BOM, importes con coma decimal y dos decimales, y cabecera en la primera fila.
4. Los valores que empiezan por `=`, `+`, `-` o `@` se neutralizan para evitar inyección de fórmulas en hojas de cálculo.
5. Se excluyen las donaciones anonimizadas.
6. Vista previa en tabla antes de descargar, con total de registros y total de importes.
7. Se informa visiblemente de que el CSV es un formato estructurado de apoyo y no el fichero oficial de la AEAT (registros de longitud fija).
8. Con los datos demo, 2026 incluye a Elena Gómez (400,00; recurrente), Carlos Ruiz (400,00; no recurrente) y a Tecnología Solidaria S.L. (naturaleza `J`, razón social intacta).

---

## Fuera de alcance

- Backend, autenticación, envío real de emails y pasarelas de pago.
- Donaciones en especie y deducciones del Impuesto sobre Sociedades.
- Presentación telemática a la AEAT y generación del fichero oficial de longitud fija del Modelo 182.
- Firma electrónica de certificados.
