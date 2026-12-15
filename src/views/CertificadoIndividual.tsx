import { useEffect, useMemo } from 'react';
import type { Certificado, EstadoApp } from '../models';
import {
  generarCertificadoIndividual,
  textoParaLectura,
} from '../services/certificadoService';
import CertificadoDocumento from '../components/CertificadoDocumento';
import { guardarEstado } from '../services/storageService';


export interface CertificadoIndividualProps {
  estado: EstadoApp;
  donacionId: string;
  onEstadoCambiado: (estado: EstadoApp) => void;
  /** Informa a la barra de accesibilidad del texto en pantalla (null si no hay certificado). */
  onTextoCertificado: (texto: string | null) => void;
  onVolver: () => void;
}

interface Resultado {
  certificado: Certificado | null;
  estadoNuevo: EstadoApp | null;
  motivo: string;
}


/** Certificado de una donación (art. 24 de la Ley 49/2002) con impresión y lectura en voz alta. */
export default function CertificadoIndividual({
  estado,
  donacionId,
  onEstadoCambiado,
  onTextoCertificado,
  onVolver,
}: CertificadoIndividualProps) {
  const resultado = useMemo<Resultado>(() => {
    try {
      const r = generarCertificadoIndividual(estado, donacionId);
      return { certificado: r.certificado, estadoNuevo: r.estado, motivo: '' };
    } catch (e) {
      const motivo = e instanceof Error ? e.message : 'No se puede emitir el certificado.';
      return { certificado: null, estadoNuevo: null, motivo };
    }
  }, [estado, donacionId]);

  const { certificado, estadoNuevo, motivo } = resultado;
  const texto = certificado ? textoParaLectura(certificado) : null;

  // Registra el certificado emitido (solo la primera vez; después se reutiliza el código).
  useEffect(() => {
    if (!estadoNuevo || estadoNuevo === estado) return;
    try {
      guardarEstado(estadoNuevo);
    } catch {
      // Si no se puede persistir, el certificado sigue mostrándose con el estado en memoria.
    }
    onEstadoCambiado(estadoNuevo);
  }, [estadoNuevo, estado, onEstadoCambiado]);

  useEffect(() => {
    onTextoCertificado(texto);
    return () => onTextoCertificado(null);
  }, [texto, onTextoCertificado]);

  if (!certificado) {
    return (
      <section>
        <p role="alert">{motivo}</p>
        <button type="button" onClick={onVolver}>
          Volver a Donaciones
        </button>
      </section>
    );
  }

  return (
    <>
      <div className="no-imprimir acciones-certificado">
        <button type="button" onClick={onVolver}>
          Volver a Donaciones
        </button>
        <button type="button" onClick={() => window.print()}>
          Imprimir
        </button>
      </div>

      <CertificadoDocumento certificado={certificado} />
    </>
  );
}
