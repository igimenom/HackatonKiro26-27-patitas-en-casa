import type { CertificadoEmitido } from './certificado';
import type { Donacion } from './donacion';
import type { Donante } from './donante';
import type { Entidad } from './entidad';

export interface EstadoApp {
  /** para migraciones */
  version: number;
  entidad: Entidad;
  donantes: Donante[];
  donaciones: Donacion[];
  certificados: CertificadoEmitido[];
  /** Último número de secuencia de certificado asignado (persistido; no se reutiliza). */
  contadorCertificados?: number;
}
