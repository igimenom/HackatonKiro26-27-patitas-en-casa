import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import datosJson from '../../public/data/datos-sinteticos.json';
import type { EstadoApp } from '../models';
import {
  CLAVE_ESTADO,
  cargarEstado,
  crearEstadoVacio,
  guardarEstado,
  restaurarDatosDemo,
} from './storageService';
import { NIF_SINTETICOS } from './validacionService';

const datosDemo = datosJson as unknown as EstadoApp;

function crearAlmacenSimulado(): Storage {
  const mapa = new Map<string, string>();
  return {
    get length() {
      return mapa.size;
    },
    clear: () => mapa.clear(),
    getItem: (k: string) => (mapa.has(k) ? (mapa.get(k) as string) : null),
    key: (i: number) => Array.from(mapa.keys())[i] ?? null,
    removeItem: (k: string) => void mapa.delete(k),
    setItem: (k: string, v: string) => void mapa.set(k, String(v)),
  };
}

function simularFetchDemo(ok = true) {
  const mock = vi.fn().mockResolvedValue({
    ok,
    status: ok ? 200 : 500,
    json: async () => structuredClone(datosDemo),
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

describe('storageService', () => {
  let almacen: Storage;

  beforeEach(() => {
    almacen = crearAlmacenSimulado();
    vi.stubGlobal('localStorage', almacen);
    Object.defineProperty(window, 'localStorage', { value: almacen, configurable: true });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('carga los datos demo y los guarda si localStorage está vacío', async () => {
    const fetchMock = simularFetchDemo();
    const { estado, errorCarga } = await cargarEstado();
    expect(errorCarga).toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(estado.donantes).toHaveLength(3);
    expect(JSON.parse(String(almacen.getItem(CLAVE_ESTADO)))).toEqual(estado);
  });

  it('usa el estado guardado sin pedir los datos demo', async () => {
    const fetchMock = simularFetchDemo();
    const guardado = { ...crearEstadoVacio(), donantes: [datosDemo.donantes[0]] };
    guardarEstado(guardado);
    const { estado } = await cargarEstado();
    expect(estado).toEqual(guardado);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([['no es JSON', '{corrupto'], ['tiene forma inválida', '{"version":1}']])(
    'recurre a los datos demo si lo guardado %s',
    async (_motivo, contenido) => {
      const fetchMock = simularFetchDemo();
      almacen.setItem(CLAVE_ESTADO, contenido);
      const { estado, errorCarga } = await cargarEstado();
      expect(errorCarga).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(estado.donantes).toHaveLength(3);
    },
  );

  it('devuelve estado vacío y errorCarga si falla la obtención de datos demo', async () => {
    simularFetchDemo(false);
    const { estado, errorCarga } = await cargarEstado();
    expect(errorCarga).toBe(true);
    expect(estado).toEqual(crearEstadoVacio());
    expect(almacen.getItem(CLAVE_ESTADO)).toBeNull();
  });

  it('restaurarDatosDemo sobrescribe los cambios guardados', async () => {
    simularFetchDemo();
    guardarEstado({ ...crearEstadoVacio(), donantes: [] });
    const { estado } = await restaurarDatosDemo();
    expect(estado.donantes).toHaveLength(3);
    expect(JSON.parse(String(almacen.getItem(CLAVE_ESTADO))).donantes).toHaveLength(3);
  });

  it('restaurarDatosDemo conserva lo guardado si falla la red', async () => {
    simularFetchDemo(false);
    const previo = { ...crearEstadoVacio(), version: 7 };
    guardarEstado(previo);
    const { errorCarga } = await restaurarDatosDemo();
    expect(errorCarga).toBe(true);
    expect(JSON.parse(String(almacen.getItem(CLAVE_ESTADO)))).toEqual(previo);
  });
});

describe('datos demo (datos-sinteticos.json)', () => {
  it('contiene la entidad G00000001 con acogimiento a la Ley 49/2002', () => {
    expect(datosDemo.entidad.nif).toBe('G00000001');
    expect(datosDemo.entidad.acogidaLey49).toBe(true);
  });

  it('contiene los 3 perfiles esperados', () => {
    const porNif = Object.fromEntries(datosDemo.donantes.map((d) => [d.nif, d]));
    expect(Object.keys(porNif).sort()).toEqual(['00000001R', '00000002W', 'B00000003']);
    expect(porNif['00000001R'].nombre).toBe('Elena Gómez');
    expect(porNif['00000002W'].nombre).toBe('Carlos Ruiz');
    expect(porNif['B00000003'].nombre).toBe('Tecnología Solidaria S.L.');
    expect(porNif['B00000003'].tipo).toBe('juridica');
  });

  it('usa únicamente NIF sintéticos', () => {
    const nifs = [datosDemo.entidad.nif, ...datosDemo.donantes.map((d) => d.nif)];
    for (const nif of nifs) expect(NIF_SINTETICOS).toContain(nif);
  });

  it('cubre los ejercicios 2024, 2025 y 2026 para cada donante', () => {
    for (const d of datosDemo.donantes) {
      const ejercicios = datosDemo.donaciones
        .filter((x) => x.donanteId === d.id)
        .map((x) => x.fecha.slice(0, 4))
        .sort();
      expect(ejercicios).toEqual(['2024', '2025', '2026']);
    }
  });

  it('importes de Elena (300/300/400 €) y Carlos (500/200/400 €)', () => {
    const importes = (nif: string) => {
      const id = datosDemo.donantes.find((d) => d.nif === nif)?.id;
      return datosDemo.donaciones
        .filter((x) => x.donanteId === id)
        .sort((a, b) => a.fecha.localeCompare(b.fecha))
        .map((x) => x.importeCentimos / 100);
    };
    expect(importes('00000001R')).toEqual([300, 300, 400]);
    expect(importes('00000002W')).toEqual([500, 200, 400]);
  });

  it('todas las donaciones referencian un donante existente', () => {
    const ids = new Set(datosDemo.donantes.map((d) => d.id));
    for (const don of datosDemo.donaciones) expect(ids.has(String(don.donanteId))).toBe(true);
  });
});
