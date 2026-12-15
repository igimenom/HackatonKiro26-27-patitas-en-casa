import { describe, expect, it } from 'vitest';
import {
  agregarDonacion,
  crearDonacion,
  derivarEjercicio,
  parsearImporte,
} from './donacionService';
import { crearEstadoVacio } from './storageService';

const HOY = new Date(2026, 5, 15);
const base = { donanteId: 'd1', fecha: '2026-03-10', importeEuros: 100, medioPago: 'bizum' as const };

describe('donacionService', () => {
  it('crea donaciones con id único, ejercicio derivable e importe en céntimos', () => {
    const a = crearDonacion({ ...base, importeEuros: 12.34 }, HOY);
    const b = crearDonacion(base, HOY);
    expect(a.id).not.toBe(b.id);
    expect(a.importeCentimos).toBe(1234);
    expect(a.anonimizada).toBe(false);
    expect(derivarEjercicio(a.fecha)).toBe(2026);
  });

  it.each([0, -5, 1.005, Number.NaN])('rechaza el importe %s', (importeEuros) => {
    expect(() => crearDonacion({ ...base, importeEuros }, HOY)).toThrow();
  });

  it('acepta importes mínimos y rechaza fechas futuras o inválidas', () => {
    expect(crearDonacion({ ...base, importeEuros: 0.01 }, HOY).importeCentimos).toBe(1);
    expect(() => crearDonacion({ ...base, fecha: '2026-06-16' }, HOY)).toThrow();
    expect(() => crearDonacion({ ...base, fecha: '2026-02-30' }, HOY)).toThrow();
    expect(crearDonacion({ ...base, fecha: '2026-06-15' }, HOY).fecha).toBe('2026-06-15');
  });

  it('exige donante', () => {
    expect(() => crearDonacion({ ...base, donanteId: '' }, HOY)).toThrow();
  });

  it('parsea importes con coma o punto', () => {
    expect(parsearImporte('12,50')).toBe(12.5);
    expect(parsearImporte('12.5')).toBe(12.5);
    expect(parsearImporte('abc')).toBeNaN();
    expect(parsearImporte('')).toBeNaN();
  });

  it('agrega donaciones sin mutar el estado', () => {
    const estado = crearEstadoVacio();
    const d1 = crearDonacion(base, HOY);
    const d2 = crearDonacion({ ...base, fecha: '2025-12-31', importeEuros: 50.5 }, HOY);
    const nuevo = agregarDonacion(agregarDonacion(estado, d1), d2);
    expect(estado.donaciones).toHaveLength(0);
    expect(nuevo.donaciones).toHaveLength(2);
  });
});
