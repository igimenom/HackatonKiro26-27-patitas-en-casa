# Plan de Implementación: Patitas en Casa

Las tareas se agrupan en 3 fases con entrega incremental. No se empieza una fase hasta que la anterior pasa su punto de control. Referencias: `requirements.md` (R-…, T-…) y `design.md`.

Convenciones: español de España en código y UI, sin `console.log`, sin secretos, NIF ficticios. Las tareas marcadas con `*` son pruebas opcionales de componentes.

---

## FASE 0: Cimientos (previos a la Fase 1)

- [x] 0.1 Inicializar proyecto Vite + React + TypeScript y Vitest. Crear estructura `models/`, `services/`, `components/`, `views/`, `legal/`, `styles/`. _(T-04)_
- [x] 0.2 Crear `index.html` con `<html lang="es">`, enlace de salto, landmarks y `<main id="contenido-principal">`. Implementar el layout base `App` con `header`, `nav aria-label="Navegación principal"` y `footer`; foco al `<h1>` y `document.title` al cambiar de vista. _(T-02.7)_
- [x] 0.3 Crear `styles/base.css` con variables de color, `:focus-visible` (`3px solid #005fcc`, offset 2px), objetivos táctiles de 44 px, mobile-first desde 320 px y `prefers-reduced-motion`. _(T-02.3, T-02.6, T-02.9, T-04.4)_
- [x] 0.4 Definir modelos en `models/` según el diseño (§3). _(T-04.1)_
- [x] 0.5 Crear `public/data/datos-sinteticos.json` con entidad `G00000001`, ejercicios 2024, 2025 y 2026 y los 3 perfiles: Elena Gómez (`00000001R`: 300/300/400 €), Carlos Ruiz (`00000002W`: 500/200/400 €) y Tecnología Solidaria S.L. (`B00000003`). _(T-01.2 a T-01.4, T-01.6)_
- [x] 0.6 Implementar `storageService` (carga inicial desde JSON si `localStorage` está vacío o corrupto, guardar, restaurar) y botón «Restaurar datos demo» con confirmación en el footer. _(T-01.1, T-01.5)_
- [x] 0.7 Pruebas de `storageService` con `localStorage` simulado y prueba que valida el JSON demo (perfiles, ejercicios, NIF sintéticos). _(T-01)_

## FASE 1: Núcleo obligatorio (Prioridad Crítica)

- [x] 1.1 `validacionService`: NIF/NIE por módulo 23, CIF por formato y control, lista `NIF_SINTETICOS`, importe y fecha. Pruebas con válidos, inválidos y los 4 NIF sintéticos. _(R-F1-06)_
- [x] 1.2 Componentes base: `CampoFormulario` (label, `aria-describedby`, `role="alert"`, `aria-invalid`), `Modal` accesible (foco atrapado, `Esc`, retorno de foco), `TablaResponsive` (tarjetas bajo 640 px con `data-label`) y `NifEnmascarado`. _(T-02, T-04.4 a T-04.6)_
- [x] 1.3 **Barra de accesibilidad**: `preferenciasService`, `vozService` y `BarraAccesibilidad` con toggle de alto contraste, texto 100/125/150 %, y lectura en voz alta (`es-ES`, con detener y mensaje si no hay soporte). Temas CSS `data-contraste` y `data-escala`. Persistencia de preferencias. _(T-02.1 a T-02.5, T-02.8)_
- [x] 1.4 **Textos legales**: `legal/avisoLegal.ts`, `legal/politicaPrivacidad.ts` y `VERSION_POLITICA`, con aviso explícito de carácter orientativo, responsable, finalidad fiscal (Ley 49/2002 y Modelo 182) y derechos RGPD. Botones «Aviso Legal» y «Política de Privacidad» en el footer que abren el `Modal`. _(T-03)_
- [x] 1.5 Vista `FichaEntidad`: formulario editable (denominación, NIF, domicilio, acogimiento Ley 49/2002), validación, guardado y confirmación `role="status"`. _(R-F1-01)_
- [x] 1.6 `consentimientoService` y vista `AltaDonante`: capa informativa básica, checkbox **desmarcado por defecto**, rechazo sin consentimiento, registro de timestamp ISO y versión de política, detección de NIF duplicado. Pruebas del servicio. _(R-F1-02)_
- [x] 1.7 Vista `Donantes`: listado responsive con NIF enmascarado y botón para revelarlo. _(R-F1-02.7, T-04.5)_
- [x] 1.8 `donacionService` (alta, derivación de ejercicio, agregados) y vista `Donaciones`: formulario (donante, fecha, importe, medio de pago), aviso informativo para efectivo, listado responsive. Pruebas de validación de importe y fecha. _(R-F1-03)_
- [x] 1.9 `certificadoService`: constantes literales de las dos cláusulas (`legal/clausulas.ts`), `importeEnLetra`, código único estable `CERT-AAAA-NNNNNN`, `textoParaLectura`, bloqueo si no hay acogimiento o la donación está anonimizada. Pruebas: texto exacto de cláusulas, código estable, importes en letra (400 €, 1,50 €, 0,01 €). _(R-F1-04.1 a 4.6, 4.9, 4.10)_
- [x] 1.10 Vista `CertificadoIndividual`: `<article>` con todos los datos del art. 24, botón «Imprimir» (`window.print()`), botón de lectura conectado a la barra, y `styles/impresion.css` básico (oculta menús, botones y barra). _(R-F1-04.7, 4.8)_
- [x] 1.11 `portabilidadService` y `FichaDonante`: descarga JSON y eliminación con confirmación que anonimiza las donaciones. Prueba: no quedan datos personales tras eliminar. _(R-F1-05)_
- [x] 1.12 **Punto de control Fase 1**: ejecutar todas las pruebas; recorrer a mano alta de donante, donación y certificado solo con teclado; comprobar 320 px y zoom 200 %; revisar impresión y lectura en voz alta; confirmar que ningún NIF aparece completo en listados.

## FASE 2: Mejoras (Prioridad Alta)

- [x] 2.1 Extender `certificadoService` con `generarCertificadoAnual(donanteId, ejercicio)`: líneas, total en cifras y letra, código estable por donante y ejercicio, rechazo sin donaciones. Pruebas con Elena 2026 (400 €) y Tecnología Solidaria 2025 (1.500 €). _(R-F2-01)_
- [x] 2.2 Vista `CertificadoAnual` con selector de donante y ejercicio, mensaje si no hay donaciones, marca visible de periódicas, impresión y lectura en voz alta. _(R-F2-01)_
- [x] 2.3 Completar `styles/impresion.css`: `@page` A4 con 15 mm, texto negro sobre blanco, `break-inside: avoid`, cabecera de tabla repetida, sin URL impresas, independencia del modo alto contraste. Comprobar vista previa a PDF de ambos certificados. _(R-F2-02)_
- [x] 2.4 Añadir a `Donaciones` el checkbox «Donación periódica» y la periodicidad condicional; mostrar la marca en listados y certificados; permitir editar la marca sin cambiar códigos emitidos. _(R-F2-03)_
- [x] 2.5 `donacionService.filtrar(...)` y vista `Historico`: filtros por donante, ejercicio, rango de fechas, medio de pago y periódicas; resumen `aria-live`; limpiar filtros; mensaje sin resultados; enlace al certificado individual. Pruebas de filtros combinados. _(R-F2-04)_
- [x] 2.6 **Punto de control Fase 2**: pruebas completas; revisar el PDF exportado de ambos certificados; filtros con teclado y lector de pantalla; 320 px y 200 % de zoom.

## FASE 3: Desafío (Prioridad Media)

- [x] 3.1 `irpfService`: `importeAnual`, `esRecurrente` y `calcularDeduccion` en céntimos. Pruebas obligatorias: Elena 2026 = 267,50 € (recurrente); Carlos 2026 = 260,00 € (no recurrente); 250 € = 200,00 €; 100 € = 80,00 €; sin histórico; Elena 2025 sin ejercicio 2023 = 220,00 €; monotonía respecto al importe. _(R-F3-01.2 a 3.6, 3.10)_
- [x] 3.2 Vista `SimuladorIrpf`: selección de donante y ejercicio o importe libre, cálculo en tiempo real, desglose con explicación de recurrencia, aviso «Simulación sin validez fiscal», `aria-live="polite"`, mensaje para personas jurídicas. _(R-F3-01)_
- [x] 3.3 `modelo182Service`: `construirRegistros` y `serializarCsv` (separador `;`, BOM UTF-8, coma decimal, `\r\n`, comillas escapadas, neutralización de fórmulas, exclusión de anonimizadas). Pruebas con 2026: Elena 400,00 recurrente, Carlos 400,00 no recurrente y Tecnología Solidaria S.L. con naturaleza `J` y razón social intacta, más prueba de inyección de fórmulas. _(R-F3-02)_
- [x] 3.4 Vista `ExportadorModelo182`: selector de ejercicio, vista previa responsive con totales, descarga `modelo182-AAAA.csv` con `Blob`, aviso de que no es el fichero oficial de la AEAT. _(R-F3-02)_
- [x] 3.5 **Punto de control Fase 3**: pruebas completas; verificar manualmente simulador y CSV con los tres perfiles; abrir el CSV en una hoja de cálculo y comprobar tildes y decimales.

## FASE 4: Cierre y entrega

- [x] 4.1 Auditoría final de accesibilidad: teclado, contraste normal y alto, zoom 200 %, 320/640/1280 px, lector de pantalla, Lighthouse/axe, `prefers-reduced-motion`. _(T-02, T-04)_
- [x] 4.2 Revisión de cumplimiento: ningún `console.log`, ningún código muerto, ningún secreto, todos los textos en español, NIF ficticios en todos los datos, NIF enmascarado en cada listado. _(T-04, steering 01 y 03)_
- [x] 4.3 Ejecutar el hook «Generar Checklist README para Entrega» para actualizar `README.md` con instrucciones, estructura de especificaciones, tabla WCAG/responsive y confirmación RGPD con datos sintéticos.

---

## Trazabilidad

| Requisito | Tareas |
|---|---|
| T-01 Datos sintéticos | 0.5, 0.6, 0.7 |
| T-02 Barra de accesibilidad | 0.2, 0.3, 1.3, 4.1 |
| T-03 Aviso Legal y Privacidad | 1.4 |
| T-04 Arquitectura y calidad | 0.1, 0.4, 1.2, 4.2 |
| R-F1-01 Ficha de la ONG | 1.5 |
| R-F1-02 Alta de donantes | 1.6, 1.7 |
| R-F1-03 Donaciones | 1.8 |
| R-F1-04 Certificado individual | 1.9, 1.10 |
| R-F1-05 Derechos del donante | 1.11 |
| R-F1-06 Validación NIF/CIF | 1.1 |
| R-F2-01 Certificado anual | 2.1, 2.2 |
| R-F2-02 Impresión PDF | 2.3 |
| R-F2-03 Donaciones periódicas | 2.4 |
| R-F2-04 Histórico filtrable | 2.5 |
| R-F3-01 Simulador IRPF | 3.1, 3.2 |
| R-F3-02 CSV Modelo 182 | 3.3, 3.4 |
