export interface ResultadoValidacion {
  valido: boolean;
  motivo?: 'formato' | 'control';
}

const LETRAS_NIF = 'TRWAGMYFPDXBNJZSQVHLCKE';
const LETRAS_CIF_INICIAL = 'ABCDEFGHJNPQRSUVW';
const CIF_CONTROL_LETRAS = 'JABCDEFGHI';
// Entidades cuyo control es siempre letra / siempre dígito (el resto admite ambos).
const CIF_SOLO_LETRA = 'PQRSNW';
const CIF_SOLO_DIGITO = 'ABEH';

/** NIF sintéticos de la demo: se aceptan sin comprobar el control (excepción documentada). */
export const NIF_SINTETICOS: readonly string[] = ['00000001R', '00000002W', 'B00000003', 'G00000001'];

function normalizar(valor: string): string {
  return (valor ?? '').toString().replace(/[\s-]/g, '').toUpperCase();
}

export function validarNifNie(valor: string): ResultadoValidacion {
  const v = normalizar(valor);
  if (NIF_SINTETICOS.includes(v)) return { valido: true };
  if (!/^(\d{8}|[XYZ]\d{7})[A-Z]$/.test(v)) return { valido: false, motivo: 'formato' };
  const cuerpo = v.slice(0, -1).replace('X', '0').replace('Y', '1').replace('Z', '2');
  const letra = LETRAS_NIF[Number(cuerpo) % 23];
  return letra === v.slice(-1) ? { valido: true } : { valido: false, motivo: 'control' };
}

export function validarCif(valor: string): ResultadoValidacion {
  const v = normalizar(valor);
  if (NIF_SINTETICOS.includes(v)) return { valido: true };
  if (!new RegExp(`^[${LETRAS_CIF_INICIAL}]\\d{7}[0-9A-J]$`).test(v)) {
    return { valido: false, motivo: 'formato' };
  }
  const digitos = v.slice(1, 8);
  let suma = 0;
  for (let i = 0; i < 7; i++) {
    const d = Number(digitos[i]);
    if (i % 2 === 0) {
      const doble = d * 2;
      suma += Math.floor(doble / 10) + (doble % 10);
    } else {
      suma += d;
    }
  }
  const control = (10 - (suma % 10)) % 10;
  const esperadaLetra = CIF_CONTROL_LETRAS[control];
  const esperadoDigito = String(control);
  const real = v.slice(-1);
  const inicial = v[0];
  const ok = CIF_SOLO_LETRA.includes(inicial)
    ? real === esperadaLetra
    : CIF_SOLO_DIGITO.includes(inicial)
      ? real === esperadoDigito
      : real === esperadaLetra || real === esperadoDigito;
  return ok ? { valido: true } : { valido: false, motivo: 'control' };
}

/** Valida un identificador fiscal: NIF/NIE o CIF. */
export function validarIdentificadorFiscal(valor: string): ResultadoValidacion {
  const v = normalizar(valor);
  return /^[A-Z]/.test(v) && !/^[XYZ]\d{7}[A-Z]$/.test(v) ? validarCif(v) : validarNifNie(v);
}

/** Importe en euros: número finito mayor que 0 con un máximo de 2 decimales. */
export function validarImporte(valor: number): boolean {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor <= 0) return false;
  return Math.abs(Math.round(valor * 100) - valor * 100) < 1e-6;
}

/** Fecha ISO `YYYY-MM-DD` real y no posterior a `hoy` (por defecto, la fecha actual). */
export function validarFechaNoFutura(fecha: string, hoy: Date = new Date()): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fecha ?? '');
  if (!m) return false;
  const [a, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(a, mes - 1, d);
  if (f.getFullYear() !== a || f.getMonth() !== mes - 1 || f.getDate() !== d) return false;
  const limite = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return f.getTime() <= limite.getTime();
}
