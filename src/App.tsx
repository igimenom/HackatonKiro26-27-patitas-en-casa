import { useEffect, useRef, useState } from 'react';
import type { EstadoApp } from './models';
import BarraAccesibilidad from './components/BarraAccesibilidad';
import Modal from './components/Modal';
import DocumentoLegalVista from './components/DocumentoLegalVista';
import FichaEntidad from './views/FichaEntidad';
import Donantes from './views/Donantes';
import FichaDonante from './views/FichaDonante';
import Donaciones from './views/Donaciones';
import CertificadoIndividual from './views/CertificadoIndividual';
import CertificadoAnual from './views/CertificadoAnual';
import Historico from './views/Historico';
import SimuladorIrpf from './views/SimuladorIrpf';
import ExportadorModelo182 from './views/ExportadorModelo182';
import { AVISO_LEGAL } from './legal/avisoLegal';
import { POLITICA_PRIVACIDAD, VERSION_POLITICA } from './legal/politicaPrivacidad';
import { cargarEstado, restaurarDatosDemo } from './services/storageService';

export interface DefinicionVista {
  id: string;
  titulo: string;
}

export const VISTAS: readonly DefinicionVista[] = [
  { id: 'inicio', titulo: 'Inicio' },
  { id: 'entidad', titulo: 'Entidad' },
  { id: 'donantes', titulo: 'Donantes' },
  { id: 'donaciones', titulo: 'Donaciones' },
  { id: 'certificado-anual', titulo: 'Certificado anual' },
  { id: 'historico', titulo: 'Histórico' },
  { id: 'simulador-irpf', titulo: 'Simulador IRPF' },
  { id: 'modelo-182', titulo: 'Modelo 182' },
];

/** Vista a la que se llega desde el listado de donaciones; no aparece en la navegación. */
const VISTA_CERTIFICADO: DefinicionVista = { id: 'certificado', titulo: 'Certificado de donación' };

/** Vista a la que se llega desde el listado de donantes; no aparece en la navegación. */
const VISTA_FICHA_DONANTE: DefinicionVista = { id: 'ficha-donante', titulo: 'Ficha del donante' };

export const NOMBRE_APLICACION = 'Patitas en Casa';

export default function App() {
  const [vistaActual, setVistaActual] = useState<string>(VISTAS[0].id);
  const encabezadoRef = useRef<HTMLHeadingElement>(null);
  const esPrimeraRenderizacion = useRef(true);

  const [estado, setEstado] = useState<EstadoApp | null>(null);
  const [mensajeEstado, setMensajeEstado] = useState('');
  const [confirmandoRestaurar, setConfirmandoRestaurar] = useState(false);
  const [legalAbierto, setLegalAbierto] = useState<'aviso' | 'privacidad' | null>(null);

  useEffect(() => {
    let activo = true;
    cargarEstado().then(({ estado, errorCarga }) => {
      if (!activo) return;
      setEstado(estado);
      if (errorCarga) {
        setMensajeEstado('No se pudieron cargar los datos demo. La aplicación se muestra sin datos.');
      }
    });
    return () => {
      activo = false;
    };
  }, []);

  async function alRestaurar() {
    setConfirmandoRestaurar(false);
    const { estado, errorCarga } = await restaurarDatosDemo();
    if (errorCarga) {
      setMensajeEstado('No se pudieron restaurar los datos demo. Se mantienen los datos actuales.');
      return;
    }
    setEstado(estado);
    setMensajeEstado('Datos demo restaurados.');
  }

  const [donacionCertificadoId, setDonacionCertificadoId] = useState<string | null>(null);
  const [textoCertificado, setTextoCertificado] = useState<string | null>(null);

  const [donanteFichaId, setDonanteFichaId] = useState<string | null>(null);
  const [vistaOrigenCertificado, setVistaOrigenCertificado] = useState<'donaciones' | 'historico'>('donaciones');

  const vista =
    vistaActual === VISTA_CERTIFICADO.id
      ? VISTA_CERTIFICADO
      : vistaActual === VISTA_FICHA_DONANTE.id
        ? VISTA_FICHA_DONANTE
        : (VISTAS.find((v) => v.id === vistaActual) ?? VISTAS[0]);

  function verFichaDonante(donanteId: string) {
    setDonanteFichaId(donanteId);
    setVistaActual(VISTA_FICHA_DONANTE.id);
  }

  function verCertificado(donacionId: string) {
    setVistaOrigenCertificado(vistaActual === 'historico' ? 'historico' : 'donaciones');
    setDonacionCertificadoId(donacionId);
    setVistaActual(VISTA_CERTIFICADO.id);
  }

  useEffect(() => {
    document.title = `${vista.titulo} · ${NOMBRE_APLICACION}`;
    // No se roba el foco en la carga inicial; solo al cambiar de vista.
    if (esPrimeraRenderizacion.current) {
      esPrimeraRenderizacion.current = false;
      return;
    }
    encabezadoRef.current?.focus();
  }, [vista]);

  return (
    <>
      <a href="#contenido-principal" className="skip-link">
        Saltar al contenido principal
      </a>
      <BarraAccesibilidad textoCertificado={textoCertificado} />
      <header>
        <p>{NOMBRE_APLICACION}</p>
      </header>
      <nav aria-label="Navegación principal">
        <ul>
          {VISTAS.map((v) => (
            <li key={v.id}>
              <button
                type="button"
                aria-current={v.id === vista.id ? 'page' : undefined}
                onClick={() => setVistaActual(v.id)}
              >
                {v.titulo}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <main id="contenido-principal">
        <h1 ref={encabezadoRef} tabIndex={-1}>
          {vista.titulo}
        </h1>
        {vista.id === 'entidad' && estado ? (
          <FichaEntidad estado={estado} onEstadoCambiado={setEstado} />
        ) : null}
        {vista.id === 'donantes' && estado ? (
          <Donantes estado={estado} onEstadoCambiado={setEstado} onVerFicha={verFichaDonante} />
        ) : null}
        {vista.id === VISTA_FICHA_DONANTE.id && estado && donanteFichaId ? (
          <FichaDonante
            estado={estado}
            donanteId={donanteFichaId}
            onEstadoCambiado={setEstado}
            onVolver={() => setVistaActual('donantes')}
          />
        ) : null}
        {vista.id === 'donaciones' && estado ? (
          <Donaciones estado={estado} onEstadoCambiado={setEstado} onVerCertificado={verCertificado} />
        ) : null}
        {vista.id === 'historico' && estado ? (
          <Historico estado={estado} onVerCertificado={verCertificado} />
        ) : null}
        {vista.id === 'simulador-irpf' && estado ? <SimuladorIrpf estado={estado} /> : null}
        {vista.id === 'modelo-182' && estado ? <ExportadorModelo182 estado={estado} /> : null}
        {vista.id === VISTA_CERTIFICADO.id && estado && donacionCertificadoId ? (
          <CertificadoIndividual
            estado={estado}
            donacionId={donacionCertificadoId}
            onEstadoCambiado={setEstado}
            onTextoCertificado={setTextoCertificado}
            onVolver={() => setVistaActual(vistaOrigenCertificado)}
          />
        ) : null}
        {vista.id === 'certificado-anual' && estado ? (
          <CertificadoAnual estado={estado} onEstadoCambiado={setEstado} onTextoCertificado={setTextoCertificado} />
        ) : null}
      </main>
      <footer>
        <p>Prototipo con datos sintéticos.</p>
        <button type="button" onClick={() => setLegalAbierto('aviso')}>
          Aviso Legal
        </button>
        <button type="button" onClick={() => setLegalAbierto('privacidad')}>
          Política de Privacidad
        </button>
        <button type="button" onClick={() => setConfirmandoRestaurar(true)}>
          Restaurar datos demo
        </button>
        <Modal
          abierto={legalAbierto === 'aviso'}
          titulo={AVISO_LEGAL.titulo}
          onCerrar={() => setLegalAbierto(null)}
        >
          <DocumentoLegalVista documento={AVISO_LEGAL} />
        </Modal>
        <Modal
          abierto={legalAbierto === 'privacidad'}
          titulo={POLITICA_PRIVACIDAD.titulo}
          onCerrar={() => setLegalAbierto(null)}
        >
          <DocumentoLegalVista documento={POLITICA_PRIVACIDAD} version={VERSION_POLITICA} />
        </Modal>
        <p role="status">{mensajeEstado}</p>
        <Modal
          abierto={confirmandoRestaurar}
          titulo="Restaurar datos demo"
          onCerrar={() => setConfirmandoRestaurar(false)}
        >
          <p>¿Restaurar los datos demo? Se sustituirán todos los datos guardados en este navegador.</p>
          <button type="button" onClick={alRestaurar}>
            Confirmar restauración
          </button>
        </Modal>
      </footer>
    </>
  );
}
