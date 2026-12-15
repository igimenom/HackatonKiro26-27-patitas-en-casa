import { describe, expect, it } from 'vitest';
import datosJson from '../../public/data/datos-sinteticos.json';
import type { Donacion, EstadoApp } from '../models';
import { calcularDeduccion, esRecurrente, importeAnual } from './irpfService';

const datos = datosJson as unknown as EstadoApp;
const donaciones = datos.donaciones;
const ELENA = 'd-001';
const CARLOS = 'd-002';

function deduccionDe(donanteId: string, ejercicio: number) {
  return calcularDeduccion(
    importeAnual(donaciones, donanteId, ejercicio),
    esRecurrente(donaciones, donanteId, ejercicio),
  );
}

describe('importeAnual', () => {
  it('suma los importes del ejercicio del donante', () => {
    expect(importeAnual(donaciones, ELENA, 2026)).toBe(40000);
    expect(importeAnual(donaciones, CARLOS, 2024)).toBe(50000);
  });

  it('excluye donaciones anonimizadas', () => {
    const lista: Donacion[] = [
      { ...donaciones[2], anonimizada: true },
      { ...donaciones[2], id: 'x', anonimizada: false, importeCentimos: 1000 },
    ];
    expect(importeAnual(lista, ELENA, 2026)).toBe(1000);
  });
});

describe('calcularDeduccion con datos demo', () => {
  it('Elena 2026 = 267,50 € (recurrente)', () => {
    const r = deduccionDe(ELENA, 2026);
    expect(r.recurrente).toBe(true);
    expect(r.deduccionTotalCentimos).toBe(26750);
  });

  it('Carlos 2026 = 260,00 € (no recurrente)', () => {
    const r = deduccionDe(CARLOS, 2026);
    expect(r.recurrente).toBe(false);
    expect(r.deduccionTotalCentimos).toBe(26000);
  });

  it('Elena 2025 sin ejercicio 2023 = 220,00 €', () => {
    const r = deduccionDe(ELENA, 2025);
    expect(r.recurrente).toBe(false);
    expect(r.deduccionTotalCentimos).toBe(22000);
  });

  it('250 € = 200,00 € sin evaluar recurrencia', () => {
    expect(calcularDeduccion(25000, true).deduccionTotalCentimos).toBe(20000);
    expect(calcularDeduccion(25000, true).recurrente).toBe(false);
  });

  it('100 € = 80,00 €', () => {
    expect(calcularDeduccion(10000, false).deduccionTotalCentimos).toBe(8000);
  });

  it('sin histórico, 400 € = 260,00 €', () => {
    expect(calcularDeduccion(40000, esRecurrente([], ELENA, 2026)).deduccionTotalCentimos).toBe(
      26000,
    );
  });
});

describe('propiedad: monotonía respecto al importe', () => {
  it('la deducción no decrece al aumentar el importe y respeta la fórmula', () => {
    for (const recurrente of [false, true]) {
      let anterior = 0;
      for (let c = 0; c <= 100000; c += 7) {
        const r = calcularDeduccion(c, recurrente);
        expect(r.deduccionTotalCentimos).toBeGreaterThanOrEqual(anterior);
        expect(r.deduccionTotalCentimos).toBe(
          Math.round(r.baseCentimos * 0.8) + Math.round(r.excesoCentimos * r.porcentajeExceso),
        );
        anterior = r.deduccionTotalCentimos;
      }
    }
  });
});
