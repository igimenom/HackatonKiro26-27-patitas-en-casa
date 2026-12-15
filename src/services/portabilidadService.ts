import type { Consentimiento, Donacion, Donante, EstadoApp } from '../models';

export interface DatosDonanteExportados {
  donante: Omit<Donante, 'consentimiento'>;
  consentimiento: Consentimiento;
  donaciones: Donacion[];
}

export function nombreFicheroDatosDonante(donanteId: string): string {
  return `datos-donante-${donanteId}.json`;
}

/** Reúne los datos del donante (derecho de acceso y portabilidad). Lanza error si no existe. */
export function exportarDatosDonante(estado: EstadoApp, donanteId: string): DatosDonanteExportados {
  const donante = estado.donantes.find((d) => d.id === donanteId);
  if (!donante) throw new Error('No se encuentra el donante solicitado.');
  const { consentimiento, ...datosPersonales } = donante;
  return {
    donante: datosPersonales,
    consentimiento,
    donaciones: estado.donaciones.filter((d) => d.donanteId === donanteId),
  };
}

/** Serializa la exportación como JSON legible. */
export function serializarDatosDonante(estado: EstadoApp, donanteId: string): string {
  return JSON.stringify(exportarDatosDonante(estado, donanteId), null, 2);
}

/** Descarga el JSON del donante como `datos-donante-{id}.json`. */
export function descargarDatosDonante(estado: EstadoApp, donanteId: string): void {
  const contenido = serializarDatosDonante(estado, donanteId);
  const blob = new Blob([contenido], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreFicheroDatosDonante(donanteId);
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Derecho de supresión: borra al donante y sus certificados, y anonimiza sus donaciones
 * (`donanteId = null`, `anonimizada = true`) para conservar la contabilidad.
 * No modifica el estado recibido.
 */
export function eliminarDonante(estado: EstadoApp, donanteId: string): EstadoApp {
  if (!estado.donantes.some((d) => d.id === donanteId)) {
    throw new Error('No se encuentra el donante solicitado.');
  }
  return {
    ...estado,
    donantes: estado.donantes.filter((d) => d.id !== donanteId),
    certificados: estado.certificados.filter((c) => c.donanteId !== donanteId),
    donaciones: estado.donaciones.map((d) =>
      d.donanteId === donanteId ? { ...d, donanteId: null, anonimizada: true } : d,
    ),
  };
}
