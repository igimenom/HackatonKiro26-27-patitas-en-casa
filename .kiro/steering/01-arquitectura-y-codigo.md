---
inclusion: always
---
# Convenciones de Arquitectura, Stack y Código Limpio

## Stack y Persistencia
- **Frontend**: HTML5 semántico, CSS moderno (o Tailwind CSS) y JavaScript/TypeScript modular (React + Vite recomendado).
- **Persistencia local**: Usar `localStorage` con un servicio centralizado (`storageService`) que inicialice automáticamente desde `/data/datos-sinteticos.json` si el almacenamiento está vacío. Incluir botón de "Restaurar datos demo" para facilitar pruebas del jurado.
- **Cero secretos**: Prohibido hardcodear API keys, tokens o contraseñas reales.

## Calidad y Modularidad
- Separar estrictamente:
  1. `models/` o `types/`: estructuras de Entidad, Donante, Donación y Certificado.
  2. `services/`: lógica de negocio pura (cálculo de deducciones IRPF, validación de formato NIF/CIF, generación de CSV Modelo 182, gestión de consentimientos RGPD).
  3. `components/` o `views/`: interfaz de usuario desacoplada de la lógica fiscal.
- Todo el código, variables de dominio, comentarios y textos de interfaz deben estar en **español de España**.
- No dejar `console.log` de depuración ni código muerto en la entrega final.