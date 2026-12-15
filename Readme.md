# Patitas en Casa

Aplicación web de gestión de donaciones y certificados fiscales para una ONG ficticia (entidad acogida a la Ley 49/2002). Permite registrar donantes y donaciones, emitir certificados individuales y anuales, simular la deducción del IRPF y exportar un CSV orientativo del Modelo 182.

> Los textos fiscales y legales son **orientativos**. La simulación del IRPF no tiene validez fiscal y el CSV no es el fichero oficial de la AEAT.

## 1. Stack

- React 18 + TypeScript, Vite 5.
- Vitest, Testing Library, jsdom y `vitest-axe` (axe-core) para pruebas.
- Sin backend: los datos viven en `localStorage` y se cargan inicialmente desde `public/data/datos-sinteticos.json`.
- Interfaz y textos en español de España.

## 2. Arranque en local

Requisitos: Node.js 18 o superior y npm.

```bash
npm install        # instala dependencias
npm run dev        # servidor de desarrollo (Vite)
npm test           # ejecuta todas las pruebas una vez (vitest --run)
npm run build      # comprueba tipos (tsc --noEmit) y genera la versión de producción
npm run preview    # sirve la versión generada
```

El botón «Restaurar datos demo» del pie de página recupera los datos sintéticos iniciales.

Resultado de la última ejecución de `npm test`: 26 ficheros, 228 pruebas, todas correctas.

## 3. Estructura del proyecto y de las especificaciones

```
.kiro/
  specs/certificados-donaciones/   requirements.md, design.md, tasks.md (plan por fases)
  steering/                        01-arquitectura-y-codigo, 02-accesibilidad-y-ui, 03-normativa-fiscal-y-rgpd
  hooks/                           actualizar-documentacion (genera este README), auditoria-accesibilidad (al guardar UI)
public/data/datos-sinteticos.json  datos de demostración
src/
  models/      tipos de datos
  services/    lógica de negocio (validación, donaciones, certificados, IRPF, Modelo 182, portabilidad, consentimiento...)
  components/  componentes reutilizables (formularios, modal, tabla responsive, barra de accesibilidad...)
  views/       pantallas
  legal/       aviso legal, política de privacidad y cláusulas del certificado
  styles/      base.css e impresion.css
```

Fases del plan: 0 cimientos, 1 núcleo (ficha de entidad, donantes, donaciones, certificado individual, derechos RGPD), 2 mejoras (certificado anual, impresión a PDF, donaciones periódicas, histórico filtrable), 3 desafío (simulador IRPF y CSV del Modelo 182), 4 cierre.

## 4. Comprobación de accesibilidad (WCAG 2.1 AA) y diseño responsive

Leyenda: **Automatizado** = cubierto por pruebas que se ejecutan con `npm test` (incluida `src/auditoriaAccesibilidad.test.tsx` con axe). **Pendiente de verificación manual** = no se ha comprobado en navegador y debe hacerse antes de dar la entrega por válida.

| Comprobación | Estado |
|---|---|
| Sin violaciones axe en Inicio, Donantes, Donaciones, Histórico, ficha de donante y certificado individual | Automatizado (correcto) |
| `lang="es"`, landmarks, enlace de salto, un único `h1` por vista y jerarquía de títulos | Automatizado (correcto) |
| Etiquetas asociadas, `aria-describedby`, `aria-invalid` y `role="alert"` en formularios | Automatizado (correcto) |
| Modal con foco atrapado, `Esc` y retorno de foco | Automatizado (correcto) |
| NIF enmascarado en listados | Automatizado (correcto) |
| Navegación completa solo con teclado | **Pendiente de verificación manual** |
| Indicador de foco visible (`:focus-visible`, 3 px) | Definido en CSS; **pendiente de verificación visual** |
| Contraste normal y alto contraste (barra de accesibilidad) | Definido en CSS; **pendiente de verificación visual** (jsdom no calcula contraste) |
| Zoom al 200 % sin pérdida de contenido | **Pendiente de verificación manual** |
| Anchos 320 px, 640 px y 1280 px (tarjetas bajo 640 px, objetivos táctiles de 44 px) | Definido en CSS; **pendiente de verificación manual** |
| `prefers-reduced-motion` | Definido en CSS; **pendiente de verificación manual** |
| Lector de pantalla (anuncios `aria-live` en resumen del histórico y simulador) | **Pendiente de verificación manual** |
| Lectura en voz alta (`es-ES`) | **Pendiente de verificación manual** (depende de las voces del navegador) |
| Impresión y exportación a PDF de los certificados (A4, 15 mm, negro sobre blanco) | **Pendiente de verificación manual** |
| Apertura del CSV del Modelo 182 en una hoja de cálculo (tildes y decimales) | **Pendiente de verificación manual**. El formato (`;`, BOM UTF-8, coma decimal) se comprueba con pruebas unitarias |
| Auditoría Lighthouse | **Pendiente de verificación manual** (no ejecutada) |

## 5. RGPD y datos sintéticos

- Todos los datos son ficticios. Los NIF/CIF de demostración son `00000001R`, `00000002W`, `B00000003` y `G00000001` (entidad). No se incluyen datos personales reales.
- Consentimiento explícito: la casilla del alta de donante está desmarcada por defecto, no se permite el alta sin consentimiento y se registra la fecha y la versión de la política.
- Capa informativa, Aviso Legal y Política de Privacidad accesibles desde el pie de página.
- Derechos del donante: descarga de sus datos en JSON (portabilidad) y eliminación con anonimización de sus donaciones.
- Minimización: NIF enmascarado en listados, con botón para revelarlo.
- Los datos se guardan solo en el navegador. No se envían a ningún servidor.
- Revisión de código: no hay `console.log` en `src/`. No hay secretos.

Esta sección documenta las medidas implementadas. No sustituye una revisión jurídica.
