import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { EstadoApp } from '../models';
import {
  descargarDatosDonante,
  eliminarDonante,
  exportarDatosDonante,
  nombreFicheroDatosDonante,
} from './portabilidadService';
import { CLAVE_ESTADO, crearEstadoVacio, guardarEstado } from './storageService';

const consentimiento = { aceptado: true as const, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' };

function crearEstado(): EstadoApp {
  const estado = crearEstadoVacio();
  estado.donantes = [
    { id: 'd1', tipo: 'fisica', nombre: 'Ana Pérez', nif: '00000001R', domicilioFiscal: 'Calle Secreta 7', email: 'ana@ejemplo.test', consentimiento },
    { id: 'd2', tipo: 'fisica', nombre: 'Luis Gil', nif: '00000002W', domicilioFiscal: 'Calle Otra 2', consentimiento },
  ];
  estado.donaciones = [
    { id: 'a', donanteId: 'd1', fecha: '2024-05-01', importeCentimos: 1000, medioPago: 'bizum', periodica: false, anonimizada: false },
    { id: 'b', donanteId: 'd2', fecha: '2024-06-01', importeCentimos: 2000, medioPago: 'tarjeta', periodica: false, anonimizada: false },
  ];
  estado.certificados = [
    { codigo: 'CERT-2024-000001', tipo: 'individual', donanteId: 'd1', donacionIds: ['a'], ejercicio: 2024, fechaExpedicion: '2024-07-01' },
    { codigo: 'CERT-2024-000002', tipo: 'individual', donanteId: 'd2', donacionIds: ['b'], ejercicio: 2024, fechaExpedicion: '2024-07-01' },
  ];
  return estado;
}

describe('portabilidadService', () => {
  beforeEach(() => {
    const mapa = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => mapa.get(k) ?? null,
        setItem: (k: string, v: string) => void mapa.set(k, String(v)),
        removeItem: (k: string) => void mapa.delete(k),
        clear: () => mapa.clear(),
      },
    });
  });

  it('exporta donante, consentimiento y solo sus donaciones', () => {
    const datos = exportarDatosDonante(crearEstado(), 'd1');
    expect(datos.donante.nombre).toBe('Ana Pérez');
    expect(datos.consentimiento).toEqual(consentimiento);
    expect(datos.donaciones.map((d) => d.id)).toEqual(['a']);
  });

  it('descarga el JSON con Blob y libera la URL', () => {
    const crear = vi.fn(() => 'blob:prueba');
    const revocar = vi.fn();
    vi.stubGlobal('URL', { createObjectURL: crear, revokeObjectURL: revocar });
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    descargarDatosDonante(crearEstado(), 'd1');
    expect(crear).toHaveBeenCalledWith(expect.any(Blob));
    expect(revocar).toHaveBeenCalledWith('blob:prueba');
    expect(clic).toHaveBeenCalled();
    expect(nombreFicheroDatosDonante('d1')).toBe('datos-donante-d1.json');
    clic.mockRestore();
    vi.unstubAllGlobals();
  });

  it('elimina al donante y sus certificados y anonimiza sus donaciones', () => {
    const original = crearEstado();
    const nuevo = eliminarDonante(original, 'd1');
    expect(nuevo.donantes.map((d) => d.id)).toEqual(['d2']);
    expect(nuevo.certificados.map((c) => c.donanteId)).toEqual(['d2']);
    expect(nuevo.donaciones.find((d) => d.id === 'a')).toMatchObject({ donanteId: null, anonimizada: true });
    expect(nuevo.donaciones.find((d) => d.id === 'b')).toMatchObject({ donanteId: 'd2', anonimizada: false });
    expect(original.donantes).toHaveLength(2);
  });

  it('no deja datos personales del donante ni en el estado ni en localStorage', () => {
    guardarEstado(eliminarDonante(crearEstado(), 'd1'));
    const guardado = window.localStorage.getItem(CLAVE_ESTADO) ?? '';
    for (const dato of ['Ana Pérez', '00000001R', 'Calle Secreta 7', 'ana@ejemplo.test', 'CERT-2024-000001']) {
      expect(guardado).not.toContain(dato);
    }
    expect(guardado).toContain('Luis Gil');
  });

  it('lanza error si el donante no existe', () => {
    expect(() => eliminarDonante(crearEstado(), 'zz')).toThrow();
    expect(() => exportarDatosDonante(crearEstado(), 'zz')).toThrow();
  });
});
