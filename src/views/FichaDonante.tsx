import { useState } from 'react';
import type { EstadoApp } from '../models';
import Modal from '../components/Modal';
import NifEnmascarado from '../components/NifEnmascarado';
import { descargarDatosDonante, eliminarDonante } from '../services/portabilidadService';
import { guardarEstado } from '../services/storageService';

export interface FichaDonanteProps {
  estado: EstadoApp;
  donanteId: string;
  onEstadoCambiado: (estado: EstadoApp) => void;
  onVolver: () => void;
}

/** Ficha del donante con descarga de sus datos (portabilidad) y supresión con confirmación. */
export default function FichaDonante({ estado, donanteId, onEstadoCambiado, onVolver }: FichaDonanteProps) {
  const [confirmando, setConfirmando] = useState(false);
  const [error, setError] = useState('');
  const donante = estado.donantes.find((d) => d.id === donanteId);

  if (!donante) {
    return (
      <section>
        <p role="status">El donante no existe o ya ha sido eliminado.</p>
        <button type="button" onClick={onVolver}>
          Volver a Donantes
        </button>
      </section>
    );
  }

  const donaciones = estado.donaciones.filter((d) => d.donanteId === donante.id).length;

  function descargar() {
    setError('');
    try {
      descargarDatosDonante(estado, donanteId);
    } catch {
      setError('No se pudieron descargar los datos.');
    }
  }

  function eliminar() {
    setConfirmando(false);
    try {
      const nuevo = eliminarDonante(estado, donanteId);
      guardarEstado(nuevo);
      onEstadoCambiado(nuevo);
      onVolver();
    } catch {
      setError('No se pudo eliminar el registro.');
    }
  }

  return (
    <section aria-labelledby="titulo-datos-donante">
      <h2 id="titulo-datos-donante">Datos del donante</h2>
      <dl>
        <dt>Nombre o razón social</dt>
        <dd>{donante.nombre}</dd>
        <dt>Tipo</dt>
        <dd>{donante.tipo === 'fisica' ? 'Persona física' : 'Persona jurídica'}</dd>
        <dt>NIF/CIF</dt>
        <dd>
          <NifEnmascarado nif={donante.nif} nombre={donante.nombre} />
        </dd>
        <dt>Domicilio fiscal</dt>
        <dd>{donante.domicilioFiscal}</dd>
        {donante.email ? (
          <>
            <dt>Correo electrónico</dt>
            <dd>{donante.email}</dd>
          </>
        ) : null}
        <dt>Consentimiento</dt>
        <dd>
          Aceptado el {new Date(donante.consentimiento.fechaHora).toLocaleString('es-ES')} (política versión{' '}
          {donante.consentimiento.versionPolitica})
        </dd>
        <dt>Donaciones registradas</dt>
        <dd>{donaciones}</dd>
      </dl>

      {error ? <p role="alert">{error}</p> : null}

      <div className="acciones-ficha">
        <button type="button" onClick={onVolver}>
          Volver a Donantes
        </button>
        <button type="button" onClick={descargar}>
          Descargar mis datos (JSON)
        </button>
        <button type="button" onClick={() => setConfirmando(true)}>
          Eliminar registro
        </button>
      </div>

      <Modal abierto={confirmando} titulo="Eliminar registro" onCerrar={() => setConfirmando(false)}>
        <p>
          Se eliminarán los datos personales de {donante.nombre} y sus certificados. Las donaciones se conservarán
          de forma anónima y no podrán generar nuevos certificados. Esta acción no se puede deshacer.
        </p>
        <button type="button" onClick={eliminar}>
          Confirmar eliminación
        </button>
      </Modal>
    </section>
  );
}
