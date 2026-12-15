---
inclusion: always
---
# Cumplimiento Legal: Ley 49/2002 (Mecenazgo) y RGPD / LOPDGDD

## 1. Requisitos del Certificado de Donación (Art. 24 Ley 49/2002)
Todo certificado (individual o anual) debe renderizar de forma clara e imprimible (`@media print` ocultando menús y botones):
- **Datos de la entidad beneficiaria**: Denominación social, NIF y domicilio fiscal.
- **Datos de la persona donante**: Nombre y apellidos (o razón social), NIF y domicilio fiscal.
- **Cláusula obligatoria de acogimiento**: *"La entidad certificante declara expresamente que se encuentra incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo."*
- **Detalle económico**: Fecha exacta de recepción, importe en euros (números y texto o formato moneda claro) y medio de pago empleado.
- **Cláusula de irrevocabilidad**: *"Se hace constar el carácter irrevocable de la donación efectuada, sin perjuicio de lo establecido en las normas imperativas civiles que regulan la revocación de donaciones."*
- **Destino**: Indicación de que el donativo se destina al cumplimiento de los fines estatutarios de interés general de la entidad.
- Código único de certificado y fecha de expedición.

## 2. Cálculo Deducción IRPF (Personas Físicas - Vigente 2026)
- **Tramo base (hasta 250 €)**: 80 % de deducción.
- **Resto que exceda de 250 €**:
  - **40 %** con carácter general.
  - **45 % (Recurrencia)**: Si en los **2 ejercicios inmediatos anteriores** el donante realizó donaciones a esta misma entidad por importe igual o superior, en cada uno de ellos, al del ejercicio anterior (ej. 2024 <= 2025 <= 2026).

## 3. Protección de Datos (RGPD, LOPDGDD y LSSI)
- **Minimización**: Recoger exclusivamente nombre/razón social, NIF y domicilio fiscal (opcionalmente email solo si se solicita envío, pero no obligatorio).
- **Consentimiento expreso**: En el alta de donante, mostrar capa informativa básica (Responsable, Finalidad: gestión de donativos y emisión de certificado fiscal Modelo 182, Derechos) y un checkbox de aceptación **desmarcado por defecto**. Guardar timestamp y versión de política aceptada.
- **Privacidad en pantalla**: En listados y tablas públicas dentro de la app, enmascarar el NIF (`***4567*`), permitiendo revelarlo mediante botón accesible o en el certificado oficial.
- **Derechos ARCO / Portabilidad**: Incluir en la ficha del donante opción para descargar sus datos en JSON y eliminar su registro (anonimizando sus donaciones contables).
- **Pie de página legal**: Enlaces permanentes en el `<footer>` a modales o vistas de **Aviso Legal** y **Política de Privacidad**, indicando explícitamente que son textos orientativos generados para el prototipo.
- **Datos sintéticos**: Prohibido usar datos reales. Todo dato de prueba debe usar NIF ficticios (ej. `00000001R`, `00000002W`, `G00000001`).