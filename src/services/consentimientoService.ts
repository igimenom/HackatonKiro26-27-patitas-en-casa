import type { Consentimiento } from '../models';

/** Registra el consentimiento. Lanza un error si la casilla no estaba marcada. */
export function crearConsentimiento(versionPolitica: string, casillaMarcada: boolean): Consentimiento {
  if (casillaMarcada !== true) {
    throw new Error('Es necesario aceptar el consentimiento para registrar al donante.');
  }
  return { aceptado: true, fechaHora: new Date().toISOString(), versionPolitica };
}
