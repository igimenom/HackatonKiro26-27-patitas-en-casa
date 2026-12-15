import type { MedioPago, Periodicidad } from './donacion';

export interface CertificadoEmitido {
  /** CERT-AAAA-NNNNNN */
  codigo: string;
  tipo: 'individual' | 'anual';
  donanteId: string;
  donacionIds: string[];
  ejercicio: number;
  fechaExpedicion: string;
}

export interface LineaCertificado {
  donacionId: string;
  /** AAAA-MM-DD */
  fecha: string;
  importeCentimos: number;
  medioPago: MedioPago;
  periodica: boolean;
  periodicidad?: Periodicidad;
}

/** Certificado con todo el contenido ya resuelto, listo para mostrar, imprimir o leer. */
export interface Certificado {
  codigo: string;
  tipo: 'individual' | 'anual';
  ejercicio: number;
  /** AAAA-MM-DD */
  fechaExpedicion: string;
  entidad: { denominacion: string; nif: string; domicilioFiscal: string };
  donante: { id: string; nombre: string; nif: string; domicilioFiscal: string };
  lineas: LineaCertificado[];
  totalCentimos: number;
  totalEnLetra: string;
  destino: string;
  clausulaAcogimiento: string;
  clausulaIrrevocabilidad: string;
}
