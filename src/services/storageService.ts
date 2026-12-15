import type { EstadoApp } from '../models';

export const CLAVE_ESTADO = 'patitas.estado.v1';
export const RUTA_DATOS_DEMO = '/data/datos-sinteticos.json';

export function crearEstadoVacio(): EstadoApp {
  return {
    version: 1,
    entidad: { denominacion: '', nif: '', domicilioFiscal: '', acogidaLey49: false },
    donantes: [],
    donaciones: [],
    certificados: [],
  };
}

export interface ResultadoCarga {
  estado: EstadoApp;
  /** true si no se pudieron obtener los datos demo y se devuelve un estado vacío. */
  errorCarga: boolean;
}

function esEstadoValido(valor: unknown): valor is EstadoApp {
  if (typeof valor !== 'object' || valor === null) return false;
  const e = valor as Partial<EstadoApp>;
  return (
    typeof e.version === 'number' &&
    typeof e.entidad === 'object' &&
    e.entidad !== null &&
    Array.isArray(e.donantes) &&
    Array.isArray(e.donaciones) &&
    Array.isArray(e.certificados)
  );
}

function leerGuardado(): EstadoApp | null {
  try {
    const bruto = window.localStorage.getItem(CLAVE_ESTADO);
    if (bruto === null) return null;
    const parseado: unknown = JSON.parse(bruto);
    return esEstadoValido(parseado) ? parseado : null;
  } catch {
    return null;
  }
}

export function guardarEstado(estado: EstadoApp): void {
  window.localStorage.setItem(CLAVE_ESTADO, JSON.stringify(estado));
}

async function obtenerDatosDemo(): Promise<EstadoApp> {
  const respuesta = await fetch(RUTA_DATOS_DEMO);
  if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
  const datos: unknown = await respuesta.json();
  if (!esEstadoValido(datos)) throw new Error('Datos demo con formato no válido');
  return datos;
}

/** Sustituye el contenido de localStorage por los datos demo. */
export async function restaurarDatosDemo(): Promise<ResultadoCarga> {
  try {
    const estado = await obtenerDatosDemo();
    guardarEstado(estado);
    return { estado, errorCarga: false };
  } catch {
    return { estado: crearEstadoVacio(), errorCarga: true };
  }
}

/** Carga el estado guardado; si falta o está corrupto, recurre a los datos demo. */
export async function cargarEstado(): Promise<ResultadoCarga> {
  const guardado = leerGuardado();
  if (guardado) return { estado: guardado, errorCarga: false };
  return restaurarDatosDemo();
}
