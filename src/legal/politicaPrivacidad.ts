import { AVISO_ORIENTATIVO } from './textoLegal';
import type { DocumentoLegal } from './textoLegal';

export const VERSION_POLITICA = '1.0-prototipo';

export const POLITICA_PRIVACIDAD: DocumentoLegal = {
  titulo: 'Política de Privacidad',
  aviso: AVISO_ORIENTATIVO,
  secciones: [
    {
      titulo: '1. Responsable del tratamiento',
      texto:
        'Asociación Patitas en Casa (ficticia), NIF G00000001, contacto privacidad@patitas-en-casa.example.',
    },
    {
      titulo: '2. Datos tratados (minimización)',
      texto:
        'Nombre y apellidos o razón social, NIF/CIF, domicilio fiscal, importe, fecha y medio de pago de las donaciones, y email opcional solo si se solicita envío.',
    },
    {
      titulo: '3. Finalidad',
      texto:
        'Gestión de donativos y emisión del certificado fiscal conforme al art. 24 de la Ley 49/2002, y cumplimiento de la declaración informativa del Modelo 182 ante la AEAT.',
    },
    {
      titulo: '4. Base jurídica',
      texto:
        'Consentimiento expreso (art. 6.1.a RGPD) y obligación legal (art. 6.1.c RGPD) para la parte fiscal.',
    },
    {
      titulo: '5. Conservación',
      texto:
        'Durante la relación y, después, durante los plazos legales fiscales y de prescripción (orientativamente 4 años, ampliables). En este prototipo, hasta restaurar o borrar los datos del navegador.',
    },
    {
      titulo: '6. Destinatarios',
      texto:
        'La AEAT, por obligación legal (Modelo 182). No hay cesiones a terceros ni transferencias internacionales. En el prototipo los datos no salen del navegador.',
    },
    {
      titulo: '7. Derechos',
      texto:
        'Acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, además de la retirada del consentimiento en cualquier momento. Puede ejercerlos desde la ficha del donante («Descargar mis datos» y «Eliminar registro») o escribiendo al contacto indicado. La supresión anonimiza las donaciones para conservar la contabilidad.',
    },
    {
      titulo: '8. Reclamaciones',
      texto: 'Ante la Agencia Española de Protección de Datos (www.aepd.es).',
    },
    {
      titulo: '9. Medidas de seguridad',
      texto:
        'Enmascaramiento del NIF en listados, almacenamiento local y ausencia de secretos en el código.',
    },
    {
      titulo: '10. Cambios',
      texto: 'La versión aceptada se guarda con cada consentimiento.',
    },
  ],
};
