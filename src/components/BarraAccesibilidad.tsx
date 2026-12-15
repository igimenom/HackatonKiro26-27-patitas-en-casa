import { useEffect, useState } from 'react';
import {
  aplicarPreferencias,
  guardarPreferencias,
  leerPreferencias,
  siguienteEscala,
  type Preferencias,
} from '../services/preferenciasService';
import * as vozService from '../services/vozService';

interface Props {
  /** Texto plano del certificado en pantalla; null/undefined si no hay ninguno. */
  textoCertificado?: string | null;
}

export default function BarraAccesibilidad({ textoCertificado = null }: Props) {
  const [preferencias, setPreferencias] = useState<Preferencias>(() => leerPreferencias());
  const [anuncio, setAnuncio] = useState('');
  const [leyendo, setLeyendo] = useState(false);

  const hayVoz = vozService.soportado();
  const hayCertificado = Boolean(textoCertificado);
  const lecturaActiva = hayVoz && hayCertificado;

  useEffect(() => {
    aplicarPreferencias(preferencias);
  }, [preferencias]);

  // Si el certificado desaparece de pantalla, se detiene la lectura.
  useEffect(() => {
    if (!hayCertificado && leyendo) {
      vozService.detener();
      setLeyendo(false);
    }
  }, [hayCertificado, leyendo]);

  useEffect(() => () => vozService.detener(), []);

  function actualizar(nuevas: Preferencias) {
    setPreferencias(nuevas);
    guardarPreferencias(nuevas);
  }

  function alternarContraste() {
    const altoContraste = !preferencias.altoContraste;
    actualizar({ ...preferencias, altoContraste });
    setAnuncio(altoContraste ? 'Alto contraste activado' : 'Alto contraste desactivado');
  }

  function cambiarEscala() {
    const escalaTexto = siguienteEscala(preferencias.escalaTexto);
    actualizar({ ...preferencias, escalaTexto });
    setAnuncio(`Tamaño de texto ${escalaTexto} %`);
  }

  function alternarLectura() {
    if (leyendo) {
      vozService.detener();
      setLeyendo(false);
      return;
    }
    if (textoCertificado && vozService.leer(textoCertificado, () => setLeyendo(false))) {
      setLeyendo(true);
    }
  }

  const motivo = !hayVoz
    ? 'La lectura en voz alta no está disponible en este navegador.'
    : !hayCertificado
      ? 'Abra un certificado para poder escucharlo.'
      : '';

  return (
    <div role="region" aria-label="Opciones de accesibilidad" className="barra-accesibilidad">
      <button type="button" aria-pressed={preferencias.altoContraste} onClick={alternarContraste}>
        Alto contraste
      </button>
      <button type="button" onClick={cambiarEscala}>
        Texto: {preferencias.escalaTexto} %
      </button>
      <button type="button" disabled={!lecturaActiva} onClick={alternarLectura}>
        {leyendo ? 'Detener lectura' : 'Leer certificado en voz alta'}
      </button>
      {motivo && <p className="barra-accesibilidad-motivo">{motivo}</p>}
      <p aria-live="polite" className="solo-lectores">
        {anuncio}
      </p>
    </div>
  );
}
