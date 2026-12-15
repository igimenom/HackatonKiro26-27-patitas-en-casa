export interface SeccionLegal {
  titulo: string;
  texto: string;
}

export interface DocumentoLegal {
  titulo: string;
  aviso: string;
  secciones: readonly SeccionLegal[];
}

export const AVISO_ORIENTATIVO =
  'Texto orientativo generado para este prototipo. No constituye asesoramiento jurídico ni sustituye a un aviso legal real.';
