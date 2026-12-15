---
inclusion: always
---
# Reglas Estrictas de Accesibilidad (WCAG 2.1 AA) y Diseño Responsive

## Estructura y Semántica HTML
- El documento raíz debe declarar `<html lang="es">`.
- Usar landmarks semánticos obligatorios en todas las vistas: `<header>`, `<nav aria-label="Navegación principal">`, `<main id="contenido-principal">`, y `<footer>`.
- Incluir un enlace de salto al inicio del `<body>`: `<a href="#contenido-principal" class="skip-link">Saltar al contenido principal</a>` visible al recibir foco.
- Mantener jerarquía estricta de encabezados: un único `<h1>` por pantalla, seguido de `<h2>` y `<h3>` sin saltar niveles.

## Teclado, Foco y Contraste
- **Navegación 100% por teclado**: Prohibido usar `<div>` o `<span>` como botones; usar siempre `<button>` o `<a>` nativos.
- **Foco visible**: Aplicar estilo de contorno de alto contraste (`outline: 3px solid #005fcc; outline-offset: 2px;`) en `:focus-visible` para todos los elementos interactivos.
- **Contraste de color**: Ratio mínimo de **4.5:1** para texto normal y **3:1** para texto grande y bordes de inputs.
- **Extras de accesibilidad (integrar barra superior de utilidades)**:
  - Botón toggle de **Modo Alto Contraste** (fondo negro/blanco puro, bordes marcados).
  - Botón toggle de **Texto Ampliado (125% / 150%)** y soporte fluido al zoom del navegador al 200% sin romper el layout.
  - Botón de **Lectura en voz alta** del certificado usando la API nativa del navegador (`window.speechSynthesis` en `es-ES`).
  - Respetar `@media (prefers-reduced-motion: reduce)` desactivando transiciones y animaciones.

## Formularios e Imágenes
- Cada `<input>`, `<select>` y `<textarea>` debe tener un `<label for="...">` explícito y visible (no depender solo de `placeholder`).
- Los mensajes de error de validación deben vincularse con `aria-describedby` y anunciarse con `role="alert"`.
- Toda imagen, logotipo o icono informativo debe llevar atributo `alt` descriptivo; los iconos puramente decorativos llevarán `aria-hidden="true"`.

## Diseño Responsive (Mobile-First desde 320px)
- Prohibido el desplazamiento horizontal (`overflow-x: hidden` nunca como parche; usar layouts flexibles/grid).
- En pantallas menores de 640px, las tablas de donantes y donaciones deben transformarse en **tarjetas apiladas** o contenedores responsivos con etiquetas visibles por campo.
- Áreas táctiles mínimas de `44px x 44px` en todos los botones y enlaces.