import type { Donacion, EstadoApp, MedioPago, Periodicidad } from '../models';
import { validarFechaNoFutura, validarImporte } from './validacionService';

export const MEDIOS_PAGO: readonly { valor: MedioPago; etiqueta: string }[] = [
  { valor: 'transferencia', etiqueta: 'Transferencia' },
  { valor: 'tarjeta', etiqueta: 'Tarjeta' },
  { valor: 'bizum', etiqueta: 'Bizum' },
  { valor: 'domiciliacion', etiqueta: 'Domiciliación' },
  { valor: 'efectivo', etiqueta: 'Efectivo' },
];

export const PERIODICIDADES: readonly { valor: Periodicidad; etiqueta: string }[] = [
  { valor: 'mensual', etiqueta: 'Mensual' },
  { valor: 'trimestral', etiqueta: 'Trimestral' },
  { valor: 'anual', etiqueta: 'Anual' },
];

export function etiquetaPeriodicidad(p: Periodicidad | undefined): string {
  return PERIODICIDADES.find((x) => x.valor === p)?.etiqueta ?? '';
}

export interface DatosDonacion {
  donanteId: string;
  /** AAAA-MM-DD */
  fecha: string;
  /** Importe en euros (con máximo 2 decimales). */
  importeEuros: number;
  medioPago: MedioPago;
  /** Marca informativa; no determina la recurrencia fiscal. */
  periodica?: boolean;
  /** Obligatoria si periodica es verdadera. */
  periodicidad?: Periodicidad;
}

/** Ejercicio fiscal (año) derivado de una fecha AAAA-MM-DD. */
export function derivarEjercicio(fecha: string): number {
  return Number(fecha.slice(0, 4));
}

export function eurosACentimos(euros: number): number {
  return Math.round(euros * 100);
}

/** Convierte texto de importe («12,50» o «12.5») a euros; NaN si no es numérico. */
export function parsearImporte(texto: string): number {
  const t = texto.trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : Number.NaN;
}

export function formatearEuros(centimos: number): string {
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(centimos / 100);
}

function validarPeriodicidad(p: Periodicidad | undefined): asserts p is Periodicidad {
  if (!PERIODICIDADES.some((x) => x.valor === p)) throw new Error('Seleccione la periodicidad de la donación periódica.');
}

let contador = 0;

function nuevoId(): string {
  contador += 1;
  return `don-${Date.now().toString(36)}-${contador}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Crea una donación dineraria validada. Lanza un error si los datos no son válidos. */
export function crearDonacion(datos: DatosDonacion, hoy: Date = new Date()): Donacion {
  if (!datos.donanteId) throw new Error('Seleccione un donante.');
  if (!validarImporte(datos.importeEuros)) {
    throw new Error('El importe debe ser mayor que 0 y tener como máximo 2 decimales.');
  }
  if (!validarFechaNoFutura(datos.fecha, hoy)) {
    throw new Error('La fecha no es válida o es posterior a hoy.');
  }
  if (!MEDIOS_PAGO.some((m) => m.valor === datos.medioPago)) throw new Error('Medio de pago no válido.');
  const periodica = datos.periodica === true;
  if (periodica) validarPeriodicidad(datos.periodicidad);
  return {
    id: nuevoId(),
    donanteId: datos.donanteId,
    fecha: datos.fecha,
    importeCentimos: eurosACentimos(datos.importeEuros),
    medioPago: datos.medioPago,
    periodica,
    ...(periodica && datos.periodicidad ? { periodicidad: datos.periodicidad } : {}),
    anonimizada: false,
  };
}

/** Devuelve un nuevo estado con la donación añadida. */
export function agregarDonacion(estado: EstadoApp, donacion: Donacion): EstadoApp {
  return { ...estado, donaciones: [...estado.donaciones, donacion] };
}

/**
 * Cambia la marca informativa de periodicidad de una donación existente.
 * No toca `certificados`: los códigos ya emitidos se conservan.
 */
export function actualizarPeriodicidad(
  estado: EstadoApp,
  donacionId: string,
  periodica: boolean,
  periodicidad?: Periodicidad,
): EstadoApp {
  if (!estado.donaciones.some((d) => d.id === donacionId)) throw new Error('Donación no encontrada.');
  if (periodica) validarPeriodicidad(periodicidad);
  return {
    ...estado,
    donaciones: estado.donaciones.map((d) => {
      if (d.id !== donacionId) return d;
      const { periodicidad: _anterior, ...resto } = d;
      return periodica ? { ...resto, periodica: true, periodicidad } : { ...resto, periodica: false };
    }),
  };
}


export interface FiltrosDonacion {
  donanteId?: string;
  ejercicio?: number;
  /** AAAA-MM-DD, inclusive. */
  desde?: string;
  /** AAAA-MM-DD, inclusive. */
  hasta?: string;
  medioPago?: MedioPago;
  periodica?: boolean;
}

/**
 * Filtra las donaciones combinando con «Y» todos los criterios informados.
 * Un criterio ausente (o cadena vacía) no restringe. El resultado se ordena de más reciente a más antigua.
 */
export function filtrar(donaciones: readonly Donacion[], filtros: FiltrosDonacion): Donacion[] {
  const { donanteId, ejercicio, desde, hasta, medioPago, periodica } = filtros;
  return donaciones
    .filter((d) => {
      if (donanteId && d.donanteId !== donanteId) return false;
      if (ejercicio !== undefined && derivarEjercicio(d.fecha) !== ejercicio) return false;
      if (desde && d.fecha < desde) return false;
      if (hasta && d.fecha > hasta) return false;
      if (medioPago && d.medioPago !== medioPago) return false;
      if (periodica !== undefined && d.periodica !== periodica) return false;
      return true;
    })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Número de donaciones y total en céntimos de una lista. */
export function resumir(donaciones: readonly Donacion[]): { cantidad: number; totalCentimos: number } {
  return {
    cantidad: donaciones.length,
    totalCentimos: donaciones.reduce((s, d) => s + d.importeCentimos, 0),
  };
}
