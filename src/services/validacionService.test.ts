import { describe, expect, it } from 'vitest';
import {
  NIF_SINTETICOS,
  validarCif,
  validarFechaNoFutura,
  validarIdentificadorFiscal,
  validarImporte,
  validarNifNie,
} from './validacionService';

describe('validarNifNie', () => {
  it('acepta NIF y NIE válidos', () => {
    expect(validarNifNie('00000001R').valido).toBe(true);
    expect(validarNifNie('X1234567L').valido).toBe(true);
    expect(validarNifNie('y1234567x').valido).toBe(true);
    expect(validarNifNie('Z1234567R').valido).toBe(true);
  });
  it('rechaza letra de control incorrecta', () => {
    expect(validarNifNie('00000001A')).toEqual({ valido: false, motivo: 'control' });
  });
  it('rechaza formato inválido', () => {
    expect(validarNifNie('1234567Z')).toEqual({ valido: false, motivo: 'formato' });
    expect(validarNifNie('')).toEqual({ valido: false, motivo: 'formato' });
  });
});

describe('validarCif', () => {
  it('acepta CIF con control correcto', () => {
    expect(validarCif('A58818501').valido).toBe(true);
  });
  it('rechaza control incorrecto y formato', () => {
    expect(validarCif('A58818502')).toEqual({ valido: false, motivo: 'control' });
    expect(validarCif('I58818501')).toEqual({ valido: false, motivo: 'formato' });
    expect(validarCif('A5881850')).toEqual({ valido: false, motivo: 'formato' });
  });
});

describe('NIF_SINTETICOS', () => {
  it('contiene los 4 NIF sintéticos', () => {
    expect(NIF_SINTETICOS).toEqual(['00000001R', '00000002W', 'B00000003', 'G00000001']);
  });
  it.each(NIF_SINTETICOS)('acepta %s sin comprobar el control', (nif) => {
    expect(validarNifNie(nif).valido).toBe(true);
    expect(validarCif(nif).valido).toBe(true);
    expect(validarIdentificadorFiscal(nif).valido).toBe(true);
  });
});

describe('validarIdentificadorFiscal', () => {
  it('enruta NIF, NIE y CIF', () => {
    expect(validarIdentificadorFiscal('00000001R').valido).toBe(true);
    expect(validarIdentificadorFiscal('X1234567L').valido).toBe(true);
    expect(validarIdentificadorFiscal('A58818501').valido).toBe(true);
    expect(validarIdentificadorFiscal('A58818502').valido).toBe(false);
  });
});

describe('validarImporte', () => {
  it('acepta importes positivos con hasta 2 decimales', () => {
    expect(validarImporte(100)).toBe(true);
    expect(validarImporte(0.01)).toBe(true);
    expect(validarImporte(10.5)).toBe(true);
  });
  it('rechaza cero, negativos, NaN y más de 2 decimales', () => {
    for (const v of [0, -5, NaN, Infinity, 1.234]) expect(validarImporte(v)).toBe(false);
  });
});

describe('validarFechaNoFutura', () => {
  const hoy = new Date(2026, 5, 15);
  it('acepta hoy y fechas pasadas', () => {
    expect(validarFechaNoFutura('2026-06-15', hoy)).toBe(true);
    expect(validarFechaNoFutura('2024-01-31', hoy)).toBe(true);
  });
  it('rechaza futuras, inexistentes y mal formadas', () => {
    expect(validarFechaNoFutura('2026-06-16', hoy)).toBe(false);
    expect(validarFechaNoFutura('2026-02-30', hoy)).toBe(false);
    expect(validarFechaNoFutura('15/06/2026', hoy)).toBe(false);
  });
});
