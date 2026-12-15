export type MedioPago = 'transferencia' | 'tarjeta' | 'bizum' | 'domiciliacion' | 'efectivo';
export type Periodicidad = 'mensual' | 'trimestral' | 'anual';

export interface Donacion {
  id: string;
  /** null si se ha anonimizado */
  donanteId: string | null;
  /** AAAA-MM-DD */
  fecha: string;
  importeCentimos: number;
  medioPago: MedioPago;
  periodica: boolean;
  periodicidad?: Periodicidad;
  anonimizada: boolean;
}
