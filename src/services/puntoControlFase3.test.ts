import { describe, expect, it } from 'vitest';
import datosJson from '../../public/data/datos-sinteticos.json';
import type { EstadoApp } from '../models';
import { calcularDeduccion, esRecurrente, importeAnual } from './irpfService';
import { construirRegistros, serializarCsv } from './modelo182Service';

// Punto de control Fase 3: verificación extremo a extremo con el JSON demo leído del disco.
const estado = datosJson as unknown as EstadoApp;

describe('Punto de control Fase 3: CSV 2026', () => {
  const csv = serializarCsv(construirRegistros(estado, 2026));
  const bytes = new TextEncoder().encode(csv);

  it('empieza por los bytes del BOM UTF-8 (EF BB BF)', () => {
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  });

  it('contiene los tres perfiles con coma decimal y sin punto decimal', () => {
    const filas = csv.split('\r\n').slice(1, -1);
    expect(filas).toHaveLength(3);
    expect(filas.join('\n')).toContain('Elena Gómez;F;A;400,00;80/45;1;0');
    expect(filas.join('\n')).toContain('Carlos Ruiz;F;A;400,00;80/40;0;0');
    expect(filas.join('\n')).toContain('Tecnología Solidaria S.L.;J;A;2000,00;;1;0');
    expect(filas.join('')).not.toMatch(/\d\.\d{2}(;|$)/);
  });

  it('codifica la «í» de Tecnología como C3 AD y no tiene caracteres de sustitución', () => {
    const aguja = [0x54, 0x65, 0x63, 0x6e, 0x6f, 0x6c, 0x6f, 0x67, 0xc3, 0xad, 0x61].join(',');
    expect([...bytes].join(',')).toContain(aguja);
    expect(csv).not.toContain('\uFFFD');
  });

  it('todas las filas tienen 10 columnas y terminan en \\r\\n', () => {
    const filas = csv.split('\r\n').filter(Boolean);
    for (const f of filas) expect(f.split(';')).toHaveLength(10);
    expect(csv.endsWith('\r\n')).toBe(true);
  });
});

describe('Punto de control Fase 3: simulador con datos demo', () => {
  const resultado = (donanteId: string) => {
    const importe = importeAnual(estado.donaciones, donanteId, 2026);
    return calcularDeduccion(importe, esRecurrente(estado.donaciones, donanteId, 2026));
  };

  it('Elena 2026: 267,50 € y recurrente', () => {
    const r = resultado('d-001');
    expect(r.deduccionTotalCentimos).toBe(26750);
    expect(r.recurrente).toBe(true);
  });

  it('Carlos 2026: 260,00 € y no recurrente', () => {
    const r = resultado('d-002');
    expect(r.deduccionTotalCentimos).toBe(26000);
    expect(r.recurrente).toBe(false);
  });
});
