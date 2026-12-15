import type { Donacion } from '../models';

/** Límite de la base de deducción al 80 % (250 €) en céntimos. */
const LIMITE_BASE_CENTIMOS = 25000;

export interface ResultadoDeduccion {
  baseCentimos: number;
  excesoCentimos: number;
  porcentajeExceso: 0.4 | 0.45;
  recurrente: boolean;
  deduccionBaseCentimos: number;
  deduccionExcesoCentimos: number;
  deduccionTotalCentimos: number;
  explicacion: string;
}

function formatearEuros(centimos: number): string {
  return `${(centimos / 100).toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} €`;
}

/** Suma, en céntimos, las donaciones no anonimizadas del donante en el ejercicio. */
export function importeAnual(
  donaciones: readonly Donacion[],
  donanteId: string,
  ejercicio: number,
): number {
  return donaciones
    .filter(
      (d) =>
        !d.anonimizada &&
        d.donanteId === donanteId &&
        Number(d.fecha.slice(0, 4)) === ejercicio,
    )
    .reduce((suma, d) => suma + d.importeCentimos, 0);
}

/** Recurrente si a2 > 0, a1 > 0 y a2 <= a1 <= a0 (ejercicios N-2, N-1 y N). */
export function esRecurrente(
  donaciones: readonly Donacion[],
  donanteId: string,
  ejercicio: number,
): boolean {
  const a0 = importeAnual(donaciones, donanteId, ejercicio);
  const a1 = importeAnual(donaciones, donanteId, ejercicio - 1);
  const a2 = importeAnual(donaciones, donanteId, ejercicio - 2);
  return a2 > 0 && a1 > 0 && a2 <= a1 && a1 <= a0;
}

/** Calcula la deducción (80 % hasta 250 €; 40 % o 45 % el exceso) en céntimos. */
export function calcularDeduccion(
  importeCentimos: number,
  recurrente: boolean,
): ResultadoDeduccion {
  const importe = Math.max(0, importeCentimos);
  const baseCentimos = Math.min(importe, LIMITE_BASE_CENTIMOS);
  const excesoCentimos = importe - baseCentimos;
  const aplicaRecurrencia = excesoCentimos > 0;
  const esRecurrenteEfectivo = aplicaRecurrencia && recurrente;
  const porcentajeExceso: 0.4 | 0.45 = esRecurrenteEfectivo ? 0.45 : 0.4;
  const deduccionBaseCentimos = Math.round(baseCentimos * 0.8);
  const deduccionExcesoCentimos = Math.round(excesoCentimos * porcentajeExceso);
  const deduccionTotalCentimos = deduccionBaseCentimos + deduccionExcesoCentimos;

  let explicacion = `El 80 % de los primeros 250 € (${formatearEuros(baseCentimos)}) da ${formatearEuros(deduccionBaseCentimos)}.`;
  if (aplicaRecurrencia) {
    explicacion += esRecurrenteEfectivo
      ? ` El exceso (${formatearEuros(excesoCentimos)}) tributa al 45 % por donación recurrente: ${formatearEuros(deduccionExcesoCentimos)}.`
      : ` El exceso (${formatearEuros(excesoCentimos)}) tributa al 40 % por no ser donación recurrente: ${formatearEuros(deduccionExcesoCentimos)}.`;
  } else {
    explicacion += ' No hay exceso, por lo que no se evalúa la recurrencia.';
  }

  return {
    baseCentimos,
    excesoCentimos,
    porcentajeExceso,
    recurrente: esRecurrenteEfectivo,
    deduccionBaseCentimos,
    deduccionExcesoCentimos,
    deduccionTotalCentimos,
    explicacion,
  };
}
