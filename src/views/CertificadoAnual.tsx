import { useEffect, useMemo, useState } from 'react';
import type { Certificado, EstadoApp } from '../models';
import CampoFormulario from '../components/CampoFormulario';
import CertificadoDocumento from '../components/CertificadoDocumento';
import { generarCertificadoAnual, textoParaLectura } from '../services/certificadoService';
import { derivarEjercicio } from '../services/donacionService';
import { guardarEstado } from '../services/storageService';

export interface CertificadoAnualProps {
  estado: EstadoApp;
  onEstadoCambiado: (estado: EstadoApp) => void;
  /** Informa a la barra de accesibilidad del texto en pantalla (null si no hay certificado). */
  onTextoCertificado: (texto: string | null) => void;
}

interface Resultado {
  certificado: Certificado | null;
  estadoNuevo: EstadoApp | null;
  motivo: string;
}

const SIN_RESULTADO: Resultado = { certificado: null, estadoNuevo: null, motivo: '' };

/** Certificado anual agrupado por donante y ejercicio (los ejercicios salen de las donaciones). */
export default function CertificadoAnual({ estado, onEstadoCambiado, onTextoCertificado }: CertificadoAnualProps) {
  const [donanteId, setDonanteId] = useState('');
  const [ejercicioElegido, setEjercicioElegido] = useState('');

  const ejercicios = useMemo(() => {
    const anios = new Set<number>();
    for (const d of estado.donaciones) {
      if (d.donanteId === donanteId && !d.anonimizada) anios.add(derivarEjercicio(d.fecha));
    }
    return [...anios].sort((a, b) => b - a);
  }, [estado.donaciones, donanteId]);

  const ejercicio = ejercicios.map(String).includes(ejercicioElegido)
    ? Number(ejercicioElegido)
    : (ejercicios[0] ?? null);

  const resultado = useMemo<Resultado>(() => {
    if (!donanteId || ejercicio === null) return SIN_RESULTADO;
    try {
      const r = generarCertificadoAnual(estado, donanteId, ejercicio);
      return { certificado: r.certificado, estadoNuevo: r.estado, motivo: '' };
    } catch (e) {
      const motivo = e instanceof Error ? e.message : 'No se puede emitir el certificado.';
      return { certificado: null, estadoNuevo: null, motivo };
    }
  }, [estado, donanteId, ejercicio]);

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

  const donanteSeleccionado = estado.donantes.find((d) => d.id === donanteId);

  return (
    <>
      <form className="no-imprimir" onSubmit={(e) => e.preventDefault()} aria-label="Selección de certificado anual">
        <CampoFormulario id="anual-donante" etiqueta="Donante">
          <select
            value={donanteId}
            onChange={(e) => {
              setDonanteId(e.target.value);
              setEjercicioElegido('');
            }}
          >
            <option value="">Seleccione un donante</option>
            {estado.donantes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </CampoFormulario>
        <CampoFormulario id="anual-ejercicio" etiqueta="Ejercicio">
          <select
            value={ejercicio === null ? '' : String(ejercicio)}
            disabled={ejercicios.length === 0}
            onChange={(e) => setEjercicioElegido(e.target.value)}
          >
            {ejercicios.length === 0 ? <option value="">Sin ejercicios</option> : null}
            {ejercicios.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </CampoFormulario>
      </form>

      {!donanteId ? <p className="no-imprimir">Seleccione un donante para ver su certificado anual.</p> : null}

      {donanteId && ejercicios.length === 0 ? (
        <p role="status">
          {donanteSeleccionado ? `${donanteSeleccionado.nombre} no` : 'El donante no'} tiene donaciones registradas:
          no se genera certificado.
        </p>
      ) : null}

      {motivo ? <p role="alert">{motivo}</p> : null}

      {certificado ? (
        <>
          <div className="no-imprimir acciones-certificado">
            <button type="button" onClick={() => window.print()}>
              Imprimir
            </button>
          </div>
          <CertificadoDocumento certificado={certificado} />
        </>
      ) : null}
    </>
  );
}
