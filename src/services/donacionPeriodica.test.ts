import { describe, expect, it } from 'vitest';
import { actualizarPeriodicidad, crearDonacion } from './donacionService';
import { generarCertificadoAnual, generarCertificadoIndividual } from './certificadoService';
import type { Donacion, EstadoApp } from '../models';

const HOY = new Date(2026, 5, 15);

function estadoBase(): EstadoApp {
  const donaciones: Donacion[] = [
    { id: 'don-1', donanteId: 'd-001', fecha: '2026-03-13', importeCentimos: 40000, medioPago: 'tarjeta', periodica: false, anonimizada: false },
    { id: 'don-2', donanteId: 'd-001', fecha: '2026-04-01', importeCentimos: 1000, medioPago: 'bizum', periodica: true, periodicidad: 'mensual', anonimizada: false },
  ];
  return {
    version: 1,
    entidad: { denominacion: 'Asociación Patitas', nif: 'G00000001', domicilioFiscal: 'Calle Ficticia 12', acogidaLey49: true },
    donantes: [
      {
        id: 'd-001',
        tipo: 'fisica',
        nombre: 'Elena Gómez',
        nif: '00000001R',
        domicilioFiscal: 'Calle Ejemplo 1',
        consentimiento: { aceptado: true, fechaHora: '2024-01-10T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
      },
    ],
    donaciones,
    certificados: [],
  };
}

describe('donación periódica en crearDonacion', () => {
  const base = { donanteId: 'd1', fecha: '2026-03-10', importeEuros: 10, medioPago: 'bizum' as const };

  it('por defecto no es periódica y no guarda periodicidad', () => {
    const d = crearDonacion(base, HOY);
    expect(d.periodica).toBe(false);
    expect(d).not.toHaveProperty('periodicidad');
  });

  it.each(['mensual', 'trimestral', 'anual'] as const)('guarda la periodicidad %s', (periodicidad) => {
    expect(crearDonacion({ ...base, periodica: true, periodicidad }, HOY)).toMatchObject({ periodica: true, periodicidad });
  });

  it('exige periodicidad si es periódica', () => {
    expect(() => crearDonacion({ ...base, periodica: true }, HOY)).toThrow();
  });

  it('ignora la periodicidad si no es periódica', () => {
    expect(crearDonacion({ ...base, periodica: false, periodicidad: 'anual' }, HOY)).not.toHaveProperty('periodicidad');
  });
});

describe('actualizarPeriodicidad', () => {
  it('marca como periódica con periodicidad sin mutar el estado original', () => {
    const estado = estadoBase();
    const nuevo = actualizarPeriodicidad(estado, 'don-1', true, 'trimestral');
    expect(nuevo.donaciones[0]).toMatchObject({ periodica: true, periodicidad: 'trimestral' });
    expect(estado.donaciones[0].periodica).toBe(false);
  });

  it('desmarca y elimina la periodicidad', () => {
    const nuevo = actualizarPeriodicidad(estadoBase(), 'don-2', false);
    expect(nuevo.donaciones[1].periodica).toBe(false);
    expect(nuevo.donaciones[1]).not.toHaveProperty('periodicidad');
  });

  it('rechaza periódica sin periodicidad y donaciones inexistentes', () => {
    expect(() => actualizarPeriodicidad(estadoBase(), 'don-1', true)).toThrow();
    expect(() => actualizarPeriodicidad(estadoBase(), 'nada', false)).toThrow();
  });

  it('no cambia los códigos de certificados ya emitidos (individual y anual)', () => {
    const ind = generarCertificadoIndividual(estadoBase(), 'don-1', HOY);
    const anual = generarCertificadoAnual(ind.estado, 'd-001', 2026, HOY);
    const codigos = anual.estado.certificados.map((c) => c.codigo);
    expect(codigos).toHaveLength(2);

    const editado = actualizarPeriodicidad(anual.estado, 'don-1', true, 'anual');
    expect(editado.certificados).toEqual(anual.estado.certificados);

    const reind = generarCertificadoIndividual(editado, 'don-1', HOY);
    const reanual = generarCertificadoAnual(reind.estado, 'd-001', 2026, HOY);
    expect(reind.certificado.codigo).toBe(ind.certificado.codigo);
    expect(reanual.certificado.codigo).toBe(anual.certificado.codigo);
    expect(reanual.estado.certificados.map((c) => c.codigo)).toEqual(codigos);
    expect(reind.certificado.lineas[0].periodica).toBe(true);
  });
});
