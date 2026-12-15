import { describe, expect, it } from 'vitest';
import datosJson from '../../public/data/datos-sinteticos.json';
import type { EstadoApp } from '../models';
import { construirRegistros, serializarCsv } from './modelo182Service';

const datos = datosJson as unknown as EstadoApp;

function clonar(): EstadoApp {
  return JSON.parse(JSON.stringify(datos)) as EstadoApp;
}

describe('construirRegistros 2026', () => {
  const registros = construirRegistros(datos, 2026);
  const porNif = (nif: string) => registros.find((r) => r.nifDonante === nif);

  it('genera un registro por donante', () => {
    expect(registros).toHaveLength(3);
  });

  it('Elena: 400,00 € recurrente, 80/45', () => {
    expect(porNif('00000001R')).toMatchObject({
      importeCentimos: 40000,
      recurrente: 1,
      porcentajeDeduccion: '80/45',
      naturaleza: 'F',
      clave: 'A',
      enEspecie: 0,
      nifEntidad: 'G00000001',
      ejercicio: 2026,
    });
  });

  it('Carlos: 400,00 € no recurrente, 80/40', () => {
    expect(porNif('00000002W')).toMatchObject({
      importeCentimos: 40000,
      recurrente: 0,
      porcentajeDeduccion: '80/40',
    });
  });

  it('Tecnología Solidaria: naturaleza J, porcentaje vacío y razón social intacta', () => {
    expect(porNif('B00000003')).toMatchObject({
      nombreRazonSocial: 'Tecnología Solidaria S.L.',
      naturaleza: 'J',
      porcentajeDeduccion: '',
      importeCentimos: 200000,
    });
  });

  it('usa 80 si el importe anual no supera 250 €', () => {
    const estado = clonar();
    estado.donaciones = estado.donaciones.filter((d) => d.donanteId !== 'd-001' || d.fecha.startsWith('2026'));
    estado.donaciones.find((d) => d.id === 'don-003')!.importeCentimos = 25000;
    expect(construirRegistros(estado, 2026).find((r) => r.nifDonante === '00000001R')?.porcentajeDeduccion).toBe('80');
  });

  it('excluye donaciones anonimizadas y donantes sin importe', () => {
    const estado = clonar();
    estado.donaciones.find((d) => d.id === 'don-003')!.anonimizada = true;
    estado.donaciones.find((d) => d.id === 'don-003')!.donanteId = null;
    const nifs = construirRegistros(estado, 2026).map((r) => r.nifDonante);
    expect(nifs).not.toContain('00000001R');
    expect(nifs).toHaveLength(2);
  });
});

describe('serializarCsv', () => {
  const csv = serializarCsv(construirRegistros(datos, 2026));
  const lineas = csv.split('\r\n');

  it('empieza con BOM UTF-8 y cabecera exacta', () => {
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(lineas[0]).toBe(
      '\uFEFFNIF_ENTIDAD;EJERCICIO;NIF_DONANTE;NOMBRE_RAZON_SOCIAL;NATURALEZA;CLAVE;IMPORTE;PORCENTAJE_DEDUCCION;RECURRENTE;EN_ESPECIE',
    );
  });

  it('usa coma decimal con dos decimales y \\r\\n', () => {
    expect(lineas[1]).toBe('G00000001;2026;00000001R;Elena Gómez;F;A;400,00;80/45;1;0');
    expect(lineas[2]).toBe('G00000001;2026;00000002W;Carlos Ruiz;F;A;400,00;80/40;0;0');
    expect(lineas[3]).toBe('G00000001;2026;B00000003;Tecnología Solidaria S.L.;J;A;2000,00;;1;0');
    expect(csv.endsWith('\r\n')).toBe(true);
  });

  it('escapa comillas dobles y separadores', () => {
    const reg = construirRegistros(datos, 2026).slice(0, 1);
    reg[0] = { ...reg[0], nombreRazonSocial: 'Ana "la; fiel"' };
    expect(serializarCsv(reg)).toContain(';"Ana ""la; fiel""";');
  });

  it('neutraliza fórmulas sin alterar nombres legítimos', () => {
    const base = construirRegistros(datos, 2026)[0];
    for (const peligroso of ['=SUMA(A1)', '+34600', '-2+3', '@cmd']) {
      const salida = serializarCsv([{ ...base, nombreRazonSocial: peligroso }]);
      expect(salida).toContain(`;'${peligroso};`);
    }
    expect(serializarCsv([{ ...base, nombreRazonSocial: 'Ana-María O\'Neil' }])).toContain(';Ana-María O\'Neil;');
  });

  it('no incluye donantes anonimizados', () => {
    const estado = clonar();
    for (const d of estado.donaciones) {
      if (d.donanteId === 'd-002') {
        d.anonimizada = true;
        d.donanteId = null;
      }
    }
    const salida = serializarCsv(construirRegistros(estado, 2026));
    expect(salida).not.toContain('Carlos');
    expect(salida).not.toContain('00000002W');
  });
});
