import type {
  Certificado,
  CertificadoEmitido,
  Donacion,
  Donante,
  EstadoApp,
  LineaCertificado,
} from '../models';
import { CLAUSULA_ACOGIMIENTO, CLAUSULA_IRREVOCABILIDAD, TEXTO_DESTINO } from '../legal/clausulas';
import { MEDIOS_PAGO, derivarEjercicio } from './donacionService';

export interface ResultadoEmision {
  certificado: Certificado;
  /** Estado con el CertificadoEmitido registrado y el contador actualizado. El llamador debe guardarlo. */
  estado: EstadoApp;
}

// ---------------------------------------------------------------------------
// Importe en letra
// ---------------------------------------------------------------------------

const BASE = [
  'cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
  'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve',
  'veinte', 'veintiuno', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis',
  'veintisiete', 'veintiocho', 'veintinueve',
];
const DECENAS = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'];
const CENTENAS = [
  '', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos',
  'setecientos', 'ochocientos', 'novecientos',
];

/** Palabras de 0..999 (sin apócope; se aplica después). */
function menorDeMil(n: number): string {
  if (n === 100) return 'cien';
  const partes: string[] = [];
  const c = Math.floor(n / 100);
  const r = n % 100;
  if (c > 0) partes.push(CENTENAS[c]);
  if (r > 0) {
    if (r < 30) partes.push(BASE[r]);
    else {
      const d = DECENAS[Math.floor(r / 10)];
      const u = r % 10;
      partes.push(u === 0 ? d : `${d} y ${BASE[u]}`);
    }
  }
  return partes.join(' ');
}

/** Aplica apócope a un final «uno» → «un» (también «veintiuno» → «veintiún»), por ir ante un sustantivo. */
function apocopar(texto: string): string {
  if (texto.endsWith('veintiuno')) return `${texto.slice(0, -'veintiuno'.length)}veintiún`;
  if (texto.endsWith('uno')) return texto.slice(0, -1);
  return texto;
}

/** Entero 0..999.999.999 en palabras, con apócope ante sustantivo (euros, céntimos, mil, millones). */
function enteroEnLetra(n: number): string {
  if (n === 0) return 'cero';
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (millones > 0) {
    partes.push(millones === 1 ? 'un millón' : `${apocopar(menorDeMil(millones))} millones`);
  }
  if (miles > 0) {
    partes.push(miles === 1 ? 'mil' : `${apocopar(menorDeMil(miles))} mil`);
  }
  if (resto > 0) partes.push(apocopar(menorDeMil(resto)));
  return partes.join(' ');
}

/** Importe en céntimos a letra: 40000 → «cuatrocientos euros», 150 → «un euro con cincuenta céntimos». */
export function importeEnLetra(centimos: number): string {
  if (!Number.isInteger(centimos) || centimos < 0 || centimos >= 1_000_000_000 * 100) {
    throw new Error('Importe fuera de rango para convertir a letra.');
  }
  const euros = Math.floor(centimos / 100);
  const cents = centimos % 100;
  const deEuros = euros >= 1_000_000 && euros % 1_000_000 === 0 ? ' de' : '';
  const textoEuros = `${enteroEnLetra(euros)}${deEuros} ${euros === 1 ? 'euro' : 'euros'}`;
  if (cents === 0) return textoEuros;
  const textoCents = `${enteroEnLetra(cents)} ${cents === 1 ? 'céntimo' : 'céntimos'}`;
  return euros === 0 ? textoCents : `${textoEuros} con ${textoCents}`;
}

// ---------------------------------------------------------------------------
// Código único
// ---------------------------------------------------------------------------

const PATRON_CODIGO = /^CERT-\d{4}-(\d{6})$/;

export function formatearCodigo(ejercicio: number, secuencia: number): string {
  return `CERT-${ejercicio}-${String(secuencia).padStart(6, '0')}`;
}

/** Último número de secuencia usado: el mayor entre el contador persistido y los códigos ya emitidos. */
function ultimaSecuencia(estado: EstadoApp): number {
  let max = estado.contadorCertificados ?? 0;
  for (const c of estado.certificados) {
    const m = PATRON_CODIGO.exec(c.codigo);
    if (m) max = Math.max(max, Number(m[1]));
  }
  return max;
}

// ---------------------------------------------------------------------------
// Fechas y textos
// ---------------------------------------------------------------------------

function fechaIso(fecha: Date): string {
  const mm = String(fecha.getMonth() + 1).padStart(2, '0');
  const dd = String(fecha.getDate()).padStart(2, '0');
  return `${fecha.getFullYear()}-${mm}-${dd}`;
}

/** «2026-03-13» → «13 de marzo de 2026». */
export function formatearFechaLarga(fechaAaaaMmDd: string): string {
  const [a, m, d] = fechaAaaaMmDd.split('-').map(Number);
  return new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(Date.UTC(a, m - 1, d)),
  );
}

function etiquetaMedio(medio: LineaCertificado['medioPago']): string {
  return MEDIOS_PAGO.find((m) => m.valor === medio)?.etiqueta ?? medio;
}

// ---------------------------------------------------------------------------
// Emisión (núcleo reutilizable por el certificado anual)
// ---------------------------------------------------------------------------

export interface PeticionEmision {
  tipo: 'individual' | 'anual';
  donante: Donante;
  donaciones: readonly Donacion[];
  ejercicio: number;
  /** Devuelve el certificado ya emitido que debe reutilizarse, si existe. */
  buscarEmitido: (certificados: readonly CertificadoEmitido[]) => CertificadoEmitido | undefined;
}

/** Valida la entidad y las donaciones. Lanza un error con mensaje en español si no procede emitir. */
export function validarEmision(estado: EstadoApp, donaciones: readonly Donacion[]): void {
  if (!estado.entidad.acogidaLey49) {
    throw new Error('La entidad no está acogida a la Ley 49/2002: no se pueden emitir certificados.');
  }
  if (donaciones.length === 0) throw new Error('No hay donaciones para certificar.');
  if (donaciones.some((d) => d.anonimizada || d.donanteId === null)) {
    throw new Error('La donación está anonimizada: no se puede emitir certificado.');
  }
}

/** Construye el certificado resuelto y devuelve el estado con el CertificadoEmitido registrado. */
export function emitirCertificado(
  estado: EstadoApp,
  peticion: PeticionEmision,
  hoy: Date = new Date(),
): ResultadoEmision {
  validarEmision(estado, peticion.donaciones);
  const { donante, donaciones, ejercicio, tipo } = peticion;

  const previo = peticion.buscarEmitido(estado.certificados);
  let codigo: string;
  let fechaExpedicion: string;
  let nuevoEstado: EstadoApp;
  if (previo) {
    codigo = previo.codigo;
    fechaExpedicion = previo.fechaExpedicion;
    nuevoEstado = estado;
  } else {
    const secuencia = ultimaSecuencia(estado) + 1;
    codigo = formatearCodigo(ejercicio, secuencia);
    fechaExpedicion = fechaIso(hoy);
    const emitido: CertificadoEmitido = {
      codigo,
      tipo,
      donanteId: donante.id,
      donacionIds: donaciones.map((d) => d.id),
      ejercicio,
      fechaExpedicion,
    };
    nuevoEstado = {
      ...estado,
      certificados: [...estado.certificados, emitido],
      contadorCertificados: secuencia,
    };
  }

  const lineas: LineaCertificado[] = donaciones.map((d) => ({
    donacionId: d.id,
    fecha: d.fecha,
    importeCentimos: d.importeCentimos,
    medioPago: d.medioPago,
    periodica: d.periodica,
    ...(d.periodicidad ? { periodicidad: d.periodicidad } : {}),
  }));
  const totalCentimos = lineas.reduce((s, l) => s + l.importeCentimos, 0);

  const certificado: Certificado = {
    codigo,
    tipo,
    ejercicio,
    fechaExpedicion,
    entidad: {
      denominacion: estado.entidad.denominacion,
      nif: estado.entidad.nif,
      domicilioFiscal: estado.entidad.domicilioFiscal,
    },
    donante: {
      id: donante.id,
      nombre: donante.nombre,
      nif: donante.nif,
      domicilioFiscal: donante.domicilioFiscal,
    },
    lineas,
    totalCentimos,
    totalEnLetra: importeEnLetra(totalCentimos),
    destino: TEXTO_DESTINO,
    clausulaAcogimiento: CLAUSULA_ACOGIMIENTO,
    clausulaIrrevocabilidad: CLAUSULA_IRREVOCABILIDAD,
  };
  return { certificado, estado: nuevoEstado };
}

/** Certificado de una única donación. Lanza un error si no procede emitirlo. */
export function generarCertificadoIndividual(
  estado: EstadoApp,
  donacionId: string,
  hoy: Date = new Date(),
): ResultadoEmision {
  const donacion = estado.donaciones.find((d) => d.id === donacionId);
  if (!donacion) throw new Error('La donación no existe.');
  validarEmision(estado, [donacion]);
  const donante = estado.donantes.find((d) => d.id === donacion.donanteId);
  if (!donante) throw new Error('El donante de la donación no existe.');
  return emitirCertificado(
    estado,
    {
      tipo: 'individual',
      donante,
      donaciones: [donacion],
      ejercicio: derivarEjercicio(donacion.fecha),
      buscarEmitido: (cs) =>
        cs.find((c) => c.tipo === 'individual' && c.donacionIds.length === 1 && c.donacionIds[0] === donacionId),
    },
    hoy,
  );
}

/** Certificado anual: todas las donaciones de un donante en un ejercicio, ordenadas por fecha. */
export function generarCertificadoAnual(
  estado: EstadoApp,
  donanteId: string,
  ejercicio: number,
  hoy: Date = new Date(),
): ResultadoEmision {
  const donante = estado.donantes.find((d) => d.id === donanteId);
  if (!donante) throw new Error('El donante no existe.');
  const donaciones = estado.donaciones
    .filter((d) => d.donanteId === donanteId && !d.anonimizada && derivarEjercicio(d.fecha) === ejercicio)
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.id.localeCompare(b.id));
  return emitirCertificado(
    estado,
    {
      tipo: 'anual',
      donante,
      donaciones,
      ejercicio,
      buscarEmitido: (cs) =>
        cs.find((c) => c.tipo === 'anual' && c.donanteId === donanteId && c.ejercicio === ejercicio),
    },
    hoy,
  );
}

// ---------------------------------------------------------------------------
// Lectura en voz alta
// ---------------------------------------------------------------------------

/** Texto plano para el sintetizador: importes en letra y fechas en formato largo. */
export function textoParaLectura(certificado: Certificado): string {
  const titulo = certificado.tipo === 'anual' ? 'Certificado anual de donaciones' : 'Certificado de donación';
  const partes: string[] = [
    `${titulo}. Código ${certificado.codigo}. Fecha de expedición: ${formatearFechaLarga(certificado.fechaExpedicion)}.`,
    `Entidad: ${certificado.entidad.denominacion}, con NIF ${certificado.entidad.nif} y domicilio fiscal en ${certificado.entidad.domicilioFiscal}.`,
    `Donante: ${certificado.donante.nombre}, con NIF ${certificado.donante.nif} y domicilio fiscal en ${certificado.donante.domicilioFiscal}.`,
  ];
  for (const l of certificado.lineas) {
    const periodica = l.periodica ? ' Donación periódica.' : '';
    partes.push(
      `Donación recibida el ${formatearFechaLarga(l.fecha)}: ${importeEnLetra(l.importeCentimos)}, mediante ${etiquetaMedio(l.medioPago).toLowerCase()}.${periodica}`,
    );
  }
  if (certificado.lineas.length > 1) {
    partes.push(`Total del ejercicio ${certificado.ejercicio}: ${certificado.totalEnLetra}.`);
  }
  partes.push(certificado.destino, certificado.clausulaAcogimiento, certificado.clausulaIrrevocabilidad);
  return partes.join(' ');
}
