import { AVISO_ORIENTATIVO } from './textoLegal';
import type { DocumentoLegal } from './textoLegal';

export const AVISO_LEGAL: DocumentoLegal = {
  titulo: 'Aviso Legal',
  aviso: AVISO_ORIENTATIVO,
  secciones: [
    {
      titulo: '1. Titular del sitio',
      texto:
        'Asociación Patitas en Casa (entidad ficticia), NIF G00000001, domicilio ficticio, correo contacto@patitas-en-casa.example.',
    },
    {
      titulo: '2. Objeto',
      texto:
        'Prototipo educativo para gestionar donativos y emitir certificados fiscales de ejemplo.',
    },
    {
      titulo: '3. Condiciones de uso',
      texto:
        'El prototipo se usa con datos sintéticos. El usuario no debe introducir datos personales reales.',
    },
    {
      titulo: '4. Carácter de los certificados y simulaciones',
      texto:
        'Los certificados y simulaciones son ilustrativos y carecen de validez fiscal y jurídica hasta su revisión por la entidad real.',
    },
    {
      titulo: '5. Propiedad intelectual',
      texto:
        'El código y los textos del prototipo pertenecen al equipo de la hackatón. Las marcas de terceros pertenecen a sus titulares.',
    },
    {
      titulo: '6. Responsabilidad',
      texto:
        'No se garantiza la disponibilidad ni la exactitud del prototipo, y no se responde de usos ajenos al prototipo.',
    },
    {
      titulo: '7. Enlaces externos',
      texto: 'No se controlan los contenidos de terceros enlazados desde el prototipo.',
    },
    {
      titulo: '8. Legislación y jurisdicción',
      texto:
        'Se aplica la legislación española, con referencia a la Ley 34/2002 (LSSI-CE) y a la Ley 49/2002.',
    },
  ],
};
