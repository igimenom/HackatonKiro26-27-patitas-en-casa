import { useEffect, useId, useState } from 'react';
import type { FormEvent } from 'react';
import type { Donante, EstadoApp, TipoPersona } from '../models';
import CampoFormulario from '../components/CampoFormulario';
import Modal from '../components/Modal';
import DocumentoLegalVista from '../components/DocumentoLegalVista';
import { POLITICA_PRIVACIDAD, VERSION_POLITICA } from '../legal/politicaPrivacidad';
import { crearConsentimiento } from '../services/consentimientoService';
import { guardarEstado } from '../services/storageService';
import { validarIdentificadorFiscal } from '../services/validacionService';

export interface AltaDonanteProps {
  estado: EstadoApp;
  onEstadoCambiado: (estado: EstadoApp) => void;
}

type Campo = 'nombre' | 'nif' | 'domicilioFiscal' | 'email' | 'consentimiento';
type Errores = Partial<Record<Campo, string>>;

const ORDEN: readonly Campo[] = ['nombre', 'nif', 'domicilioFiscal', 'email', 'consentimiento'];
const ID: Record<Campo, string> = {
  nombre: 'donante-nombre',
  nif: 'donante-nif',
  domicilioFiscal: 'donante-domicilio',
  email: 'donante-email',
  consentimiento: 'donante-consentimiento',
};

function normalizarNif(nif: string): string {
  return nif.replace(/[\s-]/g, '').toUpperCase();
}

export default function AltaDonante({ estado, onEstadoCambiado }: AltaDonanteProps) {
  const idCapa = useId();
  const [tipo, setTipo] = useState<TipoPersona>('fisica');
  const [nombre, setNombre] = useState('');
  const [nif, setNif] = useState('');
  const [domicilioFiscal, setDomicilioFiscal] = useState('');
  const [email, setEmail] = useState('');
  const [consentimiento, setConsentimiento] = useState(false);
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState('');
  const [intentoFallido, setIntentoFallido] = useState(0);
  const [politicaAbierta, setPoliticaAbierta] = useState(false);

  const camposConError = ORDEN.filter((c) => errores[c]);

  useEffect(() => {
    if (intentoFallido === 0) return;
    const primero = ORDEN.find((c) => errores[c]);
    if (primero) document.getElementById(ID[primero])?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intentoFallido]);

  function validar(): Errores {
    const e: Errores = {};
    if (!nombre.trim()) e.nombre = 'El nombre o la razón social es obligatorio.';
    const nifNorm = normalizarNif(nif);
    if (!nifNorm) {
      e.nif = 'El NIF/CIF es obligatorio.';
    } else if (!validarIdentificadorFiscal(nifNorm).valido) {
      e.nif = 'El NIF/CIF no es válido. Revise el formato y la letra de control.';
    } else if (estado.donantes.some((d) => normalizarNif(d.nif) === nifNorm)) {
      e.nif = 'Ya existe un donante con este NIF/CIF.';
    }
    if (!domicilioFiscal.trim()) e.domicilioFiscal = 'El domicilio fiscal es obligatorio.';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      e.email = 'El correo electrónico no tiene un formato válido.';
    }
    if (!consentimiento) {
      e.consentimiento =
        'Debe aceptar el tratamiento de sus datos para poder registrar al donante.';
    }
    return e;
  }

  function alEnviar(ev: FormEvent) {
    ev.preventDefault();
    setMensaje('');
    const nuevos = validar();
    setErrores(nuevos);
    if (Object.keys(nuevos).length > 0) {
      setIntentoFallido((n) => n + 1);
      return;
    }
    const donante: Donante = {
      id: `d-${Date.now().toString(36)}-${estado.donantes.length + 1}`,
      tipo,
      nombre: nombre.trim(),
      nif: normalizarNif(nif),
      domicilioFiscal: domicilioFiscal.trim(),
      ...(email.trim() ? { email: email.trim() } : {}),
      consentimiento: crearConsentimiento(VERSION_POLITICA, consentimiento),
    };
    const nuevoEstado: EstadoApp = { ...estado, donantes: [...estado.donantes, donante] };
    try {
      guardarEstado(nuevoEstado);
    } catch {
      setMensaje('No se pudo guardar el donante.');
      return;
    }
    onEstadoCambiado(nuevoEstado);
    setNombre('');
    setNif('');
    setDomicilioFiscal('');
    setEmail('');
    setConsentimiento(false);
    setErrores({});
    setMensaje(`Donante «${donante.nombre}» registrado correctamente.`);
  }

  return (
    <>
      <form onSubmit={alEnviar} noValidate aria-label="Alta de donante">
        {camposConError.length > 0 ? (
          <div role="alert" className="resumen-errores">
            <p>Hay {camposConError.length === 1 ? 'un campo' : 'campos'} con errores:</p>
            <ul>
              {camposConError.map((c) => (
                <li key={c}>
                  <a href={`#${ID[c]}`}>{errores[c]}</a>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <CampoFormulario id="donante-tipo" etiqueta="Tipo de donante">
          <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoPersona)}>
            <option value="fisica">Persona física</option>
            <option value="juridica">Persona jurídica</option>
          </select>
        </CampoFormulario>

        <CampoFormulario
          id={ID.nombre}
          etiqueta={tipo === 'fisica' ? 'Nombre y apellidos' : 'Razón social'}
          error={errores.nombre}
        >
          <input
            type="text"
            autoComplete={tipo === 'fisica' ? 'name' : 'organization'}
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
          />
        </CampoFormulario>

        <CampoFormulario id={ID.nif} etiqueta="NIF/CIF" error={errores.nif}>
          <input type="text" required value={nif} onChange={(e) => setNif(e.target.value)} />
        </CampoFormulario>

        <CampoFormulario id={ID.domicilioFiscal} etiqueta="Domicilio fiscal" error={errores.domicilioFiscal}>
          <input
            type="text"
            autoComplete="street-address"
            required
            value={domicilioFiscal}
            onChange={(e) => setDomicilioFiscal(e.target.value)}
          />
        </CampoFormulario>

        <CampoFormulario
          id={ID.email}
          etiqueta="Correo electrónico (opcional)"
          error={errores.email}
          ayuda="Solo se usa si solicita el envío del certificado."
        >
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </CampoFormulario>

        <section id={idCapa} aria-label="Información básica sobre protección de datos" className="capa-informativa">
          <h2>Información básica sobre protección de datos</h2>
          <ul>
            <li>
              <strong>Responsable:</strong> Asociación Patitas en Casa (entidad ficticia), NIF G00000001.
            </li>
            <li>
              <strong>Finalidad:</strong> gestionar donativos y emitir el certificado fiscal (Ley 49/2002) y
              la declaración del Modelo 182.
            </li>
            <li>
              <strong>Derechos:</strong> acceso, rectificación, supresión, oposición, limitación y
              portabilidad, además de retirar el consentimiento en cualquier momento.
            </li>
          </ul>
          <p>
            Más información en la{' '}
            <button type="button" className="enlace" onClick={() => setPoliticaAbierta(true)}>
              Política de Privacidad
            </button>
            .
          </p>
        </section>

        <div className="campo-formulario">
          <input
            id={ID.consentimiento}
            type="checkbox"
            checked={consentimiento}
            onChange={(e) => setConsentimiento(e.target.checked)}
            aria-invalid={errores.consentimiento ? 'true' : 'false'}
            aria-describedby={errores.consentimiento ? 'error-donante-consentimiento' : undefined}
          />{' '}
          <label htmlFor={ID.consentimiento}>
            He leído la información sobre protección de datos y consiento el tratamiento de mis datos
            para la gestión de donativos y certificados.
          </label>
          {errores.consentimiento ? (
            <p id="error-donante-consentimiento" role="alert" className="campo-error">
              {errores.consentimiento}
            </p>
          ) : null}
        </div>

        <button type="submit">Registrar donante</button>
        <p role="status">{mensaje}</p>
      </form>
      <Modal
        abierto={politicaAbierta}
        titulo={POLITICA_PRIVACIDAD.titulo}
        onCerrar={() => setPoliticaAbierta(false)}
      >
        <DocumentoLegalVista documento={POLITICA_PRIVACIDAD} version={VERSION_POLITICA} />
      </Modal>
    </>
  );
}
