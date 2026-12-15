import type { Consentimiento } from './consentimiento';

export type TipoPersona = 'fisica' | 'juridica';

export interface Donante {
  id: string;
  tipo: TipoPersona;
  /** nombre y apellidos o razón social */
  nombre: string;
  nif: string;
  domicilioFiscal: string;
  email?: string;
  consentimiento: Consentimiento;
}
