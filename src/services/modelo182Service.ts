import type { EstadoApp } from '../models';
import { esRecurrente, importeAnual } from './irpfService';

/** Límite en céntimos hasta el que solo aplica el 80 %. */
const LIMITE_BASE_CENTIMOS = 25000;

export const CABECERA_CSV = [
  'NIF_ENTIDAD',
  'EJERCICIO',
  'NIF_DONANTE',
  'NOMBRE_RAZON_SOCIAL',
  'NATURALEZA',
  'CLAVE',
  'IMPORTE',
  'PORCENTAJE_DEDUCCION',
  'RECURRENTE',
  'EN_ESPECIE',
] as const;

export interface RegistroModelo182 {
  nifEntidad: string;
  ejercicio: number;
  nifDonante: string;
  nombreRazonSocial: string;
  naturaleza: 'F' | 'J';
  clave: 'A';
  importeCentimos: number;
  /** '80', '80/40' u '80/45'; cadena vacía para personas jurídicas. */
  porcentajeDeduccion: string;
  recurrente: 0 | 1;
  enEspecie: 0;
}

/** Un registro por donante con donaciones no anonimizadas en el ejercicio. */
export function construirRegistros(estado: EstadoApp, ejercicio: number): RegistroModelo182[] {
  const registros: RegistroModelo182[] = [];
  for (const donante of estado.donantes) {
    const importe = importeAnual(estado.donaciones, donante.id, ejercicio);
    if (importe <= 0) continue;
    const recurrente = esRecurrente(estado.donaciones, donante.id, ejercicio);
    let porcentaje = '';
    if (donante.tipo === 'fisica') {
      if (importe <= LIMITE_BASE_CENTIMOS) porcentaje = '80';
      else porcentaje = recurrente ? '80/45' : '80/40';
    }
    registros.push({
      nifEntidad: estado.entidad.nif,
      ejercicio,
      nifDonante: donante.nif,
      nombreRazonSocial: donante.nombre,
      naturaleza: donante.tipo === 'fisica' ? 'F' : 'J',
      clave: 'A',
      importeCentimos: importe,
      porcentajeDeduccion: porcentaje,
      recurrente: recurrente ? 1 : 0,
      enEspecie: 0,
    });
  }
  return registros;
}

function formatearImporte(centimos: number): string {
  const entero = Math.trunc(centimos / 100);
  const resto = String(Math.abs(centimos % 100)).padStart(2, '0');
  return `${entero},${resto}`;
}

/** Evita la inyección de fórmulas en hojas de cálculo. */
function neutralizarFormula(valor: string): string {
  return /^[=+\-@\t\r]/.test(valor) ? `'${valor}` : valor;
}

function escaparCelda(valor: string): string {
  const texto = neutralizarFormula(valor);
  return /[;"\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
}

/** CSV con BOM UTF-8, separador `;`, saltos `\r\n` y coma decimal. */
export function serializarCsv(registros: readonly RegistroModelo182[]): string {
  const filas = registros.map((r) =>
    [
      escaparCelda(r.nifEntidad),
      String(r.ejercicio),
      escaparCelda(r.nifDonante),
      escaparCelda(r.nombreRazonSocial),
      r.naturaleza,
      r.clave,
      formatearImporte(r.importeCentimos),
      r.porcentajeDeduccion,
      String(r.recurrente),
      String(r.enEspecie),
    ].join(';'),
  );
  return `\uFEFF${[CABECERA_CSV.join(';'), ...filas].join('\r\n')}\r\n`;
}
