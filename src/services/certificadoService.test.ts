import { describe, expect, it } from 'vitest';
import type { Donacion, Donante, EstadoApp } from '../models';
import { CLAUSULA_ACOGIMIENTO, CLAUSULA_IRREVOCABILIDAD } from '../legal/clausulas';
import {
  formatearCodigo,
  generarCertificadoAnual,
  generarCertificadoIndividual,
  importeEnLetra,
  textoParaLectura,
} from './certificadoService';

const HOY = new Date(2026, 5, 15);

const donante: Donante = {
  id: 'd-001',
  tipo: 'fisica',
  nombre: 'Elena Gómez',
  nif: '00000001R',
  domicilioFiscal: 'Calle Ejemplo 1, 28001 Madrid',
  consentimiento: { aceptado: true, fechaHora: '2024-01-10T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
};

function donacion(id: string, extra: Partial<Donacion> = {}): Donacion {
  return {
    id,
    donanteId: 'd-001',
    fecha: '2026-03-13',
    importeCentimos: 40000,
    medioPago: 'tarjeta',
    periodica: false,
    anonimizada: false,
    ...extra,
  };
}

function estadoBase(extra: Partial<EstadoApp> = {}): EstadoApp {
  return {
    version: 1,
    entidad: {
      denominacion: 'Asociación Protectora Patitas en Casa',
      nif: 'G00000001',
      domicilioFiscal: 'Calle Ficticia 12, 28000 Madrid',
      acogidaLey49: true,
    },
    donantes: [donante],
    donaciones: [donacion('don-1'), donacion('don-2', { fecha: '2026-04-01', importeCentimos: 150 })],
    certificados: [],
    ...extra,
  };
}

describe('cláusulas legales', () => {
  it('coinciden literalmente con R-F1-04.2 y R-F1-04.4', () => {
    expect(CLAUSULA_ACOGIMIENTO).toBe(
      'La entidad certificante declara expresamente que se encuentra incluida entre las entidades beneficiarias del mecenazgo reguladas en el artículo 16 de la Ley 49/2002, de 23 de diciembre, de régimen fiscal de las entidades sin fines lucrativos y de los incentivos fiscales al mecenazgo.',
    );
    expect(CLAUSULA_IRREVOCABILIDAD).toBe(
      'Se hace constar el carácter irrevocable de la donación efectuada, sin perjuicio de lo establecido en las normas imperativas civiles que regulan la revocación de donaciones.',
    );
  });
});

describe('importeEnLetra', () => {
  it.each([
    [40000, 'cuatrocientos euros'],
    [150, 'un euro con cincuenta céntimos'],
    [1, 'un céntimo'],
    [0, 'cero euros'],
    [100, 'un euro'],
    [2150, 'veintiún euros con cincuenta céntimos'],
    [10000, 'cien euros'],
    [10100, 'ciento un euros'],
    [150000, 'mil quinientos euros'],
    [200000, 'dos mil euros'],
    [2100000, 'veintiún mil euros'],
    [100000000, 'un millón de euros'],
    [25, 'veinticinco céntimos'],
    [3199, 'treinta y un euros con noventa y nueve céntimos'],
  ])('%i céntimos → %s', (centimos, esperado) => {
    expect(importeEnLetra(centimos)).toBe(esperado);
  });

  it('rechaza importes negativos o no enteros', () => {
    expect(() => importeEnLetra(-1)).toThrow();
    expect(() => importeEnLetra(1.5)).toThrow();
  });
});

describe('generarCertificadoIndividual', () => {
  it('resuelve todo el contenido y registra el CertificadoEmitido', () => {
    const { certificado, estado } = generarCertificadoIndividual(estadoBase(), 'don-1', HOY);
    expect(certificado.codigo).toBe('CERT-2026-000001');
    expect(certificado.fechaExpedicion).toBe('2026-06-15');
    expect(certificado.entidad.nif).toBe('G00000001');
    expect(certificado.donante.nif).toBe('00000001R');
    expect(certificado.totalCentimos).toBe(40000);
    expect(certificado.totalEnLetra).toBe('cuatrocientos euros');
    expect(certificado.clausulaAcogimiento).toBe(CLAUSULA_ACOGIMIENTO);
    expect(certificado.clausulaIrrevocabilidad).toBe(CLAUSULA_IRREVOCABILIDAD);
    expect(estado.certificados).toHaveLength(1);
    expect(estado.certificados[0]).toMatchObject({
      codigo: 'CERT-2026-000001',
      tipo: 'individual',
      donanteId: 'd-001',
      donacionIds: ['don-1'],
      ejercicio: 2026,
    });
    expect(estado.contadorCertificados).toBe(1);
  });

  it('reutiliza el código y no duplica el registro al emitir de nuevo', () => {
    const primero = generarCertificadoIndividual(estadoBase(), 'don-1', HOY);
    const segundo = generarCertificadoIndividual(primero.estado, 'don-1', new Date(2027, 0, 2));
    expect(segundo.certificado.codigo).toBe(primero.certificado.codigo);
    expect(segundo.certificado.fechaExpedicion).toBe('2026-06-15');
    expect(segundo.estado.certificados).toHaveLength(1);
  });

  it('asigna secuencias correlativas a donaciones distintas', () => {
    const a = generarCertificadoIndividual(estadoBase(), 'don-1', HOY);
    const b = generarCertificadoIndividual(a.estado, 'don-2', HOY);
    expect(b.certificado.codigo).toBe('CERT-2026-000002');
  });

  it('no reutiliza números tras borrar certificados (contador persistido)', () => {
    const a = generarCertificadoIndividual(estadoBase(), 'don-1', HOY);
    const sinCertificados = { ...a.estado, certificados: [] };
    const b = generarCertificadoIndividual(sinCertificados, 'don-2', HOY);
    expect(b.certificado.codigo).toBe('CERT-2026-000002');
  });

  it('no modifica el estado de entrada', () => {
    const estado = estadoBase();
    generarCertificadoIndividual(estado, 'don-1', HOY);
    expect(estado.certificados).toHaveLength(0);
  });

  it('se bloquea si la entidad no está acogida a la Ley 49/2002', () => {
    const estado = estadoBase();
    estado.entidad.acogidaLey49 = false;
    expect(() => generarCertificadoIndividual(estado, 'don-1', HOY)).toThrow(/Ley 49\/2002/);
  });

  it('se bloquea si la donación está anonimizada', () => {
    const estado = estadoBase({
      donaciones: [donacion('don-1', { donanteId: null, anonimizada: true })],
    });
    expect(() => generarCertificadoIndividual(estado, 'don-1', HOY)).toThrow(/anonimizada/);
  });

  it('falla si la donación no existe', () => {
    expect(() => generarCertificadoIndividual(estadoBase(), 'nada', HOY)).toThrow();
  });
});

describe('generarCertificadoAnual', () => {
  const empresa: Donante = {
    id: 'd-003',
    tipo: 'juridica',
    nombre: 'Tecnología Solidaria S.L.',
    nif: 'B00000003',
    domicilioFiscal: 'Calle Empresa 3, 28003 Madrid',
    consentimiento: { aceptado: true, fechaHora: '2024-01-10T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
  };

  function estadoEmpresa(): EstadoApp {
    return estadoBase({
      donantes: [donante, empresa],
      donaciones: [
        donacion('e-2', { donanteId: 'd-003', fecha: '2025-09-01', importeCentimos: 100000, periodica: true, periodicidad: 'anual' }),
        donacion('e-1', { donanteId: 'd-003', fecha: '2025-03-01', importeCentimos: 50000 }),
        donacion('e-3', { donanteId: 'd-003', fecha: '2026-01-05', importeCentimos: 70000 }),
        donacion('don-1'),
      ],
    });
  }

  it('Elena 2026: una línea de 400 €, total en cifras y letra', () => {
    const { certificado, estado } = generarCertificadoAnual(estadoBase({ donaciones: [donacion('don-1')] }), 'd-001', 2026, HOY);
    expect(certificado.tipo).toBe('anual');
    expect(certificado.lineas).toHaveLength(1);
    expect(certificado.totalCentimos).toBe(40000);
    expect(certificado.totalEnLetra).toBe('cuatrocientos euros');
    expect(certificado.codigo).toBe('CERT-2026-000001');
    expect(estado.certificados[0]).toMatchObject({ tipo: 'anual', donanteId: 'd-001', ejercicio: 2026 });
  });

  it('Tecnología Solidaria 2025: 1.500 €, ordenado por fecha y con marca de periódica', () => {
    const { certificado } = generarCertificadoAnual(estadoEmpresa(), 'd-003', 2025, HOY);
    expect(certificado.totalCentimos).toBe(150000);
    expect(certificado.totalEnLetra).toBe('mil quinientos euros');
    expect(certificado.lineas.map((l) => l.donacionId)).toEqual(['e-1', 'e-2']);
    expect(certificado.lineas.map((l) => l.periodica)).toEqual([false, true]);
    expect(certificado.lineas[1].periodicidad).toBe('anual');
    expect(textoParaLectura(certificado)).toContain('Donación periódica.');
  });

  it('el código es estable por donante y ejercicio y no duplica el registro', () => {
    const a = generarCertificadoAnual(estadoEmpresa(), 'd-003', 2025, HOY);
    const b = generarCertificadoAnual(a.estado, 'd-003', 2025, new Date(2027, 0, 2));
    expect(b.certificado.codigo).toBe(a.certificado.codigo);
    expect(b.certificado.fechaExpedicion).toBe('2026-06-15');
    expect(b.estado.certificados).toHaveLength(1);
    const c = generarCertificadoAnual(b.estado, 'd-003', 2026, HOY);
    expect(c.certificado.codigo).not.toBe(a.certificado.codigo);
  });

  it('rechaza si no hay donaciones en el ejercicio', () => {
    expect(() => generarCertificadoAnual(estadoEmpresa(), 'd-001', 2025, HOY)).toThrow(/No hay donaciones/);
  });

  it('rechaza si la entidad no está acogida a la Ley 49/2002', () => {
    const estado = estadoEmpresa();
    estado.entidad.acogidaLey49 = false;
    expect(() => generarCertificadoAnual(estado, 'd-003', 2025, HOY)).toThrow(/Ley 49\/2002/);
  });
});

describe('formatearCodigo y textoParaLectura', () => {
  it('rellena la secuencia a 6 dígitos', () => {
    expect(formatearCodigo(2025, 42)).toBe('CERT-2025-000042');
  });

  it('el texto de lectura incluye importe en letra, fecha larga y las dos cláusulas', () => {
    const { certificado } = generarCertificadoIndividual(estadoBase(), 'don-1', HOY);
    const texto = textoParaLectura(certificado);
    expect(texto).toContain('cuatrocientos euros');
    expect(texto).toContain('13 de marzo de 2026');
    expect(texto).toContain('CERT-2026-000001');
    expect(texto).toContain(CLAUSULA_ACOGIMIENTO);
    expect(texto).toContain(CLAUSULA_IRREVOCABILIDAD);
  });
});
