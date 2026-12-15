import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Entidad, EstadoApp } from '../models';
import CampoFormulario from '../components/CampoFormulario';
import { guardarEstado } from '../services/storageService';
import { validarIdentificadorFiscal } from '../services/validacionService';

export interface FichaEntidadProps {
  estado: EstadoApp;
  onEstadoCambiado: (estado: EstadoApp) => void;
}

type CampoEntidad = 'denominacion' | 'nif' | 'domicilioFiscal';
type Errores = Partial<Record<CampoEntidad, string>>;

const ORDEN_CAMPOS: readonly CampoEntidad[] = ['denominacion', 'nif', 'domicilioFiscal'];
const ID_CAMPO: Record<CampoEntidad, string> = {
  denominacion: 'entidad-denominacion',
  nif: 'entidad-nif',
  domicilioFiscal: 'entidad-domicilio',
};

export function validarEntidad(e: Entidad): Errores {
  const errores: Errores = {};
  if (!e.denominacion.trim()) errores.denominacion = 'La denominación es obligatoria.';
  if (!e.nif.trim()) {
    errores.nif = 'El NIF es obligatorio.';
  } else if (!validarIdentificadorFiscal(e.nif).valido) {
    errores.nif = 'El NIF no es válido. Revise el formato y la letra de control.';
  }
  if (!e.domicilioFiscal.trim()) errores.domicilioFiscal = 'El domicilio fiscal es obligatorio.';
  return errores;
}

export default function FichaEntidad({ estado, onEstadoCambiado }: FichaEntidadProps) {
  const [datos, setDatos] = useState<Entidad>(estado.entidad);
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState('');
  const [intentoFallido, setIntentoFallido] = useState(0);

  useEffect(() => {
    setDatos(estado.entidad);
  }, [estado.entidad]);

  const camposConError = ORDEN_CAMPOS.filter((c) => errores[c]);

  useEffect(() => {
    if (intentoFallido === 0) return;
    const primero = ORDEN_CAMPOS.find((c) => errores[c]);
    if (primero) document.getElementById(ID_CAMPO[primero])?.focus();
    // El foco queda en el primer campo inválido; el resumen es un role="alert" y se anuncia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intentoFallido]);

  function alEnviar(ev: FormEvent) {
    ev.preventDefault();
    setMensaje('');
    const nuevos = validarEntidad(datos);
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      setIntentoFallido((n) => n + 1);
      return;
    }
    const entidad: Entidad = {
      ...datos,
      denominacion: datos.denominacion.trim(),
      nif: datos.nif.trim().toUpperCase(),
      domicilioFiscal: datos.domicilioFiscal.trim(),
    };
    const nuevoEstado: EstadoApp = { ...estado, entidad };
    try {
      guardarEstado(nuevoEstado);
    } catch {
      setMensaje('No se pudieron guardar los datos de la entidad.');
      return;
    }
    setDatos(entidad);
    onEstadoCambiado(nuevoEstado);
    setMensaje('Datos de la entidad guardados correctamente.');
  }

  function cambiar(campo: CampoEntidad, valor: string) {
    setDatos((d) => ({ ...d, [campo]: valor }));
  }

  return (
    <form onSubmit={alEnviar} noValidate aria-label="Ficha de la entidad">
      {camposConError.length > 0 ? (
        <div role="alert" className="resumen-errores">
          <p>Hay {camposConError.length === 1 ? 'un campo' : 'campos'} con errores:</p>
          <ul>
            {camposConError.map((c) => (
              <li key={c}>
                <a href={`#${ID_CAMPO[c]}`}>{errores[c]}</a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <CampoFormulario id={ID_CAMPO.denominacion} etiqueta="Denominación" error={errores.denominacion}>
        <input
          type="text"
          autoComplete="organization"
          required
          value={datos.denominacion}
          onChange={(e) => cambiar('denominacion', e.target.value)}
        />
      </CampoFormulario>

      <CampoFormulario id={ID_CAMPO.nif} etiqueta="NIF" error={errores.nif}>
        <input
          type="text"
          required
          value={datos.nif}
          onChange={(e) => cambiar('nif', e.target.value)}
        />
      </CampoFormulario>

      <CampoFormulario
        id={ID_CAMPO.domicilioFiscal}
        etiqueta="Domicilio fiscal"
        error={errores.domicilioFiscal}
      >
        <input
          type="text"
          autoComplete="street-address"
          required
          value={datos.domicilioFiscal}
          onChange={(e) => cambiar('domicilioFiscal', e.target.value)}
        />
      </CampoFormulario>

      <div className="campo-formulario">
        <input
          id="entidad-ley49"
          type="checkbox"
          checked={datos.acogidaLey49}
          onChange={(e) => setDatos((d) => ({ ...d, acogidaLey49: e.target.checked }))}
        />{' '}
        <label htmlFor="entidad-ley49">
          La entidad está acogida al régimen fiscal de la Ley 49/2002 (art. 16)
        </label>
      </div>

      {!datos.acogidaLey49 ? (
        <p className="aviso">
          Aviso: sin el acogimiento a la Ley 49/2002 no se pueden emitir certificados de donación.
        </p>
      ) : null}

      <button type="submit">Guardar</button>
      <p role="status">{mensaje}</p>
    </form>
  );
}
