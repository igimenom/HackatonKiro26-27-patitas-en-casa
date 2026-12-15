import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { Donacion, EstadoApp, MedioPago, Periodicidad } from '../models';
import CampoFormulario from '../components/CampoFormulario';
import TablaResponsive from '../components/TablaResponsive';
import {
  MEDIOS_PAGO,
  PERIODICIDADES,
  actualizarPeriodicidad,
  agregarDonacion,
  crearDonacion,
  derivarEjercicio,
  etiquetaPeriodicidad,
  formatearEuros,
  parsearImporte,
} from '../services/donacionService';
import { guardarEstado } from '../services/storageService';
import { validarFechaNoFutura, validarImporte } from '../services/validacionService';

export interface DonacionesProps {
  estado: EstadoApp;
  onEstadoCambiado: (estado: EstadoApp) => void;
  /** Abre el certificado de la donación indicada. Si no se pasa, no se muestra el enlace. */
  onVerCertificado?: (donacionId: string) => void;
}

type Campo = 'donante' | 'fecha' | 'importe' | 'periodicidad';
type Errores = Partial<Record<Campo, string>>;

const ORDEN: readonly Campo[] = ['donante', 'fecha', 'importe', 'periodicidad'];
const ID: Record<Campo, string> = {
  donante: 'donacion-donante',
  fecha: 'donacion-fecha',
  importe: 'donacion-importe',
  periodicidad: 'donacion-periodicidad',
};

function formatearFecha(fecha: string): string {
  const [a, m, d] = fecha.split('-');
  return `${d}/${m}/${a}`;
}

/** Listado de donaciones dinerarias sobre el formulario de registro. */
export default function Donaciones({ estado, onEstadoCambiado, onVerCertificado }: DonacionesProps) {
  const [donanteId, setDonanteId] = useState('');
  const [fecha, setFecha] = useState('');
  const [importe, setImporte] = useState('');
  const [medioPago, setMedioPago] = useState<MedioPago>('transferencia');
  const [periodica, setPeriodica] = useState(false);
  const [periodicidad, setPeriodicidad] = useState<Periodicidad | ''>('');
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [edPeriodica, setEdPeriodica] = useState(false);
  const [edPeriodicidad, setEdPeriodicidad] = useState<Periodicidad | ''>('');
  const [errorEdicion, setErrorEdicion] = useState('');
  const [mensajeEdicion, setMensajeEdicion] = useState('');
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState('');
  const [intentoFallido, setIntentoFallido] = useState(0);

  const camposConError = ORDEN.filter((c) => errores[c]);

  useEffect(() => {
    if (intentoFallido === 0) return;
    const primero = ORDEN.find((c) => errores[c]);
    if (primero) document.getElementById(ID[primero])?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intentoFallido]);

  function nombreDonante(d: Donacion): string {
    if (d.anonimizada || d.donanteId === null) return 'Donante anonimizado';
    return estado.donantes.find((x) => x.id === d.donanteId)?.nombre ?? 'Donante desconocido';
  }

  function validar(): Errores {
    const e: Errores = {};
    if (!donanteId) e.donante = 'Seleccione un donante.';
    if (!fecha) {
      e.fecha = 'La fecha es obligatoria.';
    } else if (!validarFechaNoFutura(fecha)) {
      e.fecha = 'La fecha no es válida o es posterior a hoy.';
    }
    const euros = parsearImporte(importe);
    if (!importe.trim()) {
      e.importe = 'El importe es obligatorio.';
    } else if (!validarImporte(euros)) {
      e.importe = 'El importe debe ser mayor que 0 y tener como máximo 2 decimales.';
    }
    if (periodica && !periodicidad) e.periodicidad = 'Seleccione la periodicidad de la donación periódica.';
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
    const donacion = crearDonacion({ donanteId, fecha, importeEuros: parsearImporte(importe),
      medioPago,
      periodica,
      periodicidad: periodica && periodicidad ? periodicidad : undefined,
    });
    const nuevoEstado = agregarDonacion(estado, donacion);
    try {
      guardarEstado(nuevoEstado);
    } catch {
      setMensaje('No se pudo guardar la donación.');
      return;
    }
    onEstadoCambiado(nuevoEstado);
    setFecha('');
    setImporte('');
    setPeriodica(false);
    setPeriodicidad('');
    setErrores({});
    setMensaje(`Donación de ${formatearEuros(donacion.importeCentimos)} registrada correctamente.`);
  }

  function empezarEdicion(d: Donacion) {
    setEditandoId(d.id);
    setEdPeriodica(d.periodica);
    setEdPeriodicidad(d.periodicidad ?? '');
    setErrorEdicion('');
    setMensajeEdicion('');
  }

  function guardarEdicion(ev: FormEvent) {
    ev.preventDefault();
    if (!editandoId) return;
    if (edPeriodica && !edPeriodicidad) {
      setErrorEdicion('Seleccione la periodicidad de la donación periódica.');
      return;
    }
    const nuevoEstado = actualizarPeriodicidad(estado, editandoId, edPeriodica, edPeriodicidad || undefined);
    try {
      guardarEstado(nuevoEstado);
    } catch {
      setErrorEdicion('No se pudo guardar el cambio.');
      return;
    }
    onEstadoCambiado(nuevoEstado);
    setEditandoId(null);
    setMensajeEdicion('Marca de donación periódica actualizada. Los certificados ya emitidos conservan su código.');
  }

  const donacionEditada = estado.donaciones.find((d) => d.id === editandoId);

  const ordenadas = [...estado.donaciones].sort((a, b) => b.fecha.localeCompare(a.fecha));

  return (
    <>
      <section aria-labelledby="titulo-listado-donaciones">
        <h2 id="titulo-listado-donaciones">Listado de donaciones</h2>
        <TablaResponsive<Donacion>
          titulo="Listado de donaciones"
          filas={ordenadas}
          idFila={(d) => d.id}
          vacio="Todavía no hay donaciones registradas. Puede registrar la primera con el formulario siguiente."
          columnas={[
            { clave: 'fecha', titulo: 'Fecha', render: (d) => formatearFecha(d.fecha) },
            { clave: 'ejercicio', titulo: 'Ejercicio', render: (d) => String(derivarEjercicio(d.fecha)) },
            { clave: 'donante', titulo: 'Donante', render: nombreDonante },
            { clave: 'importe', titulo: 'Importe', render: (d) => formatearEuros(d.importeCentimos) },
            {
              clave: 'medioPago',
              titulo: 'Medio de pago',
              render: (d) => MEDIOS_PAGO.find((m) => m.valor === d.medioPago)?.etiqueta ?? d.medioPago,
            },
            {
              clave: 'periodica',
              titulo: 'Periódica',
              render: (d: Donacion) =>
                d.periodica ? `Sí (${etiquetaPeriodicidad(d.periodicidad).toLowerCase()})` : 'No',
            },
            {
              clave: 'editar',
              titulo: 'Marca periódica',
              render: (d: Donacion) => (
                <button
                  type="button"
                  aria-label={`Editar marca periódica de la donación del ${formatearFecha(d.fecha)} de ${nombreDonante(d)}`}
                  onClick={() => empezarEdicion(d)}
                >
                  Editar
                </button>
              ),
            },
            ...(onVerCertificado
              ? [
                  {
                    clave: 'certificado',
                    titulo: 'Certificado',
                    render: (d: Donacion) => (
                      <button
                        type="button"
                        aria-label={`Ver certificado de la donación del ${formatearFecha(d.fecha)} de ${nombreDonante(d)}`}
                        onClick={() => onVerCertificado(d.id)}
                      >
                        Ver certificado
                      </button>
                    ),
                  },
                ]
              : []),
          ]}
        />
        {mensajeEdicion ? <p role="status">{mensajeEdicion}</p> : null}
      </section>

      {donacionEditada ? (
        <form onSubmit={guardarEdicion} noValidate aria-label="Editar marca de donación periódica">
          <h2>Editar marca periódica</h2>
          <p className="campo-ayuda">
            Donación del {formatearFecha(donacionEditada.fecha)} de {nombreDonante(donacionEditada)} por{' '}
            {formatearEuros(donacionEditada.importeCentimos)}. Cambiar la marca no modifica los códigos de los certificados ya emitidos.
          </p>
          <div className="campo-formulario">
            <input id="edicion-periodica" type="checkbox" checked={edPeriodica} onChange={(e) => setEdPeriodica(e.target.checked)} />
            <label htmlFor="edicion-periodica">Donación periódica</label>
          </div>
          {edPeriodica ? (
            <CampoFormulario id="edicion-periodicidad" etiqueta="Periodicidad" error={errorEdicion || undefined}>
              <select required value={edPeriodicidad} onChange={(e) => setEdPeriodicidad(e.target.value as Periodicidad | '')}>
                <option value="">Seleccione la periodicidad</option>
                {PERIODICIDADES.map((p) => (
                  <option key={p.valor} value={p.valor}>
                    {p.etiqueta}
                  </option>
                ))}
              </select>
            </CampoFormulario>
          ) : errorEdicion ? (
            <p role="alert" className="campo-error">{errorEdicion}</p>
          ) : null}
          <button type="submit">Guardar marca</button>
          <button type="button" onClick={() => setEditandoId(null)}>Cancelar</button>
        </form>
      ) : null}

      <form onSubmit={alEnviar} noValidate aria-label="Registro de donación">
        <h2>Registrar donación dineraria</h2>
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

        <CampoFormulario id={ID.donante} etiqueta="Donante" error={errores.donante}>
          <select required value={donanteId} onChange={(e) => setDonanteId(e.target.value)}>
            <option value="">Seleccione un donante</option>
            {estado.donantes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </CampoFormulario>

        <CampoFormulario id={ID.fecha} etiqueta="Fecha de recepción" error={errores.fecha}>
          <input type="date" required value={fecha} onChange={(e) => setFecha(e.target.value)} />
        </CampoFormulario>

        <CampoFormulario
          id={ID.importe}
          etiqueta="Importe en euros"
          error={errores.importe}
          ayuda="Mayor que 0, con un máximo de 2 decimales. Ejemplo: 25,50"
        >
          <input
            type="text"
            inputMode="decimal"
            required
            value={importe}
            onChange={(e) => setImporte(e.target.value)}
          />
        </CampoFormulario>

        <CampoFormulario id="donacion-medio" etiqueta="Medio de pago">
          <select value={medioPago} onChange={(e) => setMedioPago(e.target.value as MedioPago)}>
            {MEDIOS_PAGO.map((m) => (
              <option key={m.valor} value={m.valor}>
                {m.etiqueta}
              </option>
            ))}
          </select>
        </CampoFormulario>

        {medioPago === 'efectivo' ? (
          <p role="note" className="aviso-informativo">
            Aviso informativo: los pagos en efectivo tienen limitaciones legales (por ejemplo, la Ley
            7/2012 limita los pagos en efectivo y, para deducir un donativo, debe poder acreditarse su
            realización). Este aviso no impide registrar la donación.
          </p>
        ) : null}

        <div className="campo-formulario">
          <input id="donacion-periodica" type="checkbox" checked={periodica} onChange={(e) => setPeriodica(e.target.checked)} aria-describedby="ayuda-periodica" />
          <label htmlFor="donacion-periodica">Donación periódica</label>
          <p id="ayuda-periodica" className="campo-ayuda">
            Marca informativa: no determina la recurrencia fiscal a efectos de la deducción.
          </p>
        </div>

        {periodica ? (
          <CampoFormulario id={ID.periodicidad} etiqueta="Periodicidad" error={errores.periodicidad}>
            <select required value={periodicidad} onChange={(e) => setPeriodicidad(e.target.value as Periodicidad | '')}>
              <option value="">Seleccione la periodicidad</option>
              {PERIODICIDADES.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.etiqueta}
                </option>
              ))}
            </select>
          </CampoFormulario>
        ) : null}

        <p className="campo-ayuda">Solo se registran donaciones dinerarias; no se admiten donaciones en especie.</p>

        <button type="submit">Registrar donación</button>
        <p role="status">{mensaje}</p>
      </form>
    </>
  );
}


