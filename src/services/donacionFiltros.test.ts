import { describe, expect, it } from 'vitest';
import { filtrar, resumir } from './donacionService';
import type { Donacion } from '../models';

const D: Donacion[] = [
  { id: 'a', donanteId: 'd1', fecha: '2025-03-14', importeCentimos: 30000, medioPago: 'transferencia', periodica: false, anonimizada: false },
  { id: 'b', donanteId: 'd1', fecha: '2026-03-13', importeCentimos: 40000, medioPago: 'tarjeta', periodica: false, anonimizada: false },
  { id: 'c', donanteId: 'd2', fecha: '2026-05-18', importeCentimos: 40000, medioPago: 'transferencia', periodica: true, periodicidad: 'anual', anonimizada: false },
  { id: 'd', donanteId: 'd2', fecha: '2026-06-01', importeCentimos: 1050, medioPago: 'transferencia', periodica: true, periodicidad: 'mensual', anonimizada: false },
  { id: 'e', donanteId: null, fecha: '2026-07-01', importeCentimos: 500, medioPago: 'efectivo', periodica: false, anonimizada: true },
];

const ids = (l: Donacion[]) => l.map((d) => d.id);

describe('donacionService.filtrar', () => {
  it('sin filtros devuelve todo, de más reciente a más antiguo', () => {
    expect(ids(filtrar(D, {}))).toEqual(['e', 'd', 'c', 'b', 'a']);
  });

  it('filtra por donante, ejercicio, medio de pago y periódica de forma individual', () => {
    expect(ids(filtrar(D, { donanteId: 'd1' }))).toEqual(['b', 'a']);
    expect(ids(filtrar(D, { ejercicio: 2025 }))).toEqual(['a']);
    expect(ids(filtrar(D, { medioPago: 'efectivo' }))).toEqual(['e']);
    expect(ids(filtrar(D, { periodica: true }))).toEqual(['d', 'c']);
    expect(ids(filtrar(D, { periodica: false }))).toEqual(['e', 'b', 'a']);
  });

  it('el rango de fechas incluye los extremos', () => {
    expect(ids(filtrar(D, { desde: '2026-03-13', hasta: '2026-05-18' }))).toEqual(['c', 'b']);
  });

  it('combina todos los criterios con Y', () => {
    expect(
      ids(filtrar(D, { donanteId: 'd2', ejercicio: 2026, desde: '2026-05-01', hasta: '2026-12-31', medioPago: 'transferencia', periodica: true })),
    ).toEqual(['d', 'c']);
    expect(ids(filtrar(D, { donanteId: 'd2', medioPago: 'transferencia', periodica: true, desde: '2026-06-01' }))).toEqual(['d']);
  });

  it('devuelve lista vacía con criterios incompatibles o rango invertido', () => {
    expect(filtrar(D, { donanteId: 'd1', medioPago: 'efectivo' })).toEqual([]);
    expect(filtrar(D, { desde: '2026-06-01', hasta: '2026-01-01' })).toEqual([]);
  });

  it('trata cadenas vacías como ausencia de filtro y no incluye anonimizadas al filtrar por donante', () => {
    expect(filtrar(D, { donanteId: '', desde: '', hasta: '' })).toHaveLength(5);
    expect(ids(filtrar(D, { donanteId: 'd2' }))).not.toContain('e');
  });

  it('no modifica la lista de entrada', () => {
    const copia = [...D];
    filtrar(D, {});
    expect(D).toEqual(copia);
  });
});

describe('donacionService.resumir', () => {
  it('cuenta y suma en céntimos', () => {
    expect(resumir(filtrar(D, { donanteId: 'd2' }))).toEqual({ cantidad: 2, totalCentimos: 41050 });
    expect(resumir([])).toEqual({ cantidad: 0, totalCentimos: 0 });
  });
});
