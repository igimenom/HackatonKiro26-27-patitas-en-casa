import { useMemo, useState } from 'react';
import type { Donacion, EstadoApp, MedioPago } from '../models';
import CampoFormulario from '../components/CampoFormulario';
import TablaResponsive from '../components/TablaResponsive';
import {
  MEDIOS_PAGO,
  derivarEjercicio,
  etiquetaPeriodicidad,
  filtrar,
  formatearEuros,
  resumir,
} from '../services/donacionService';

export interface HistoricoProps {
  estado: EstadoApp;
  /** Abre el certificado individual de la donación indicada. */
  onVerCertificado?: (donacionId: string) => void;
}

type FiltroPeriodica = '' | 'si' | 'no';

function formatearFecha(fecha: string): string {
  const [a, m, d] = fecha.split('-');
  return `${d}/${m}/${a}`;
}

/** Histórico de donaciones con filtros combinables. */
export default function Historico({ estado, onVerCertificado }: HistoricoProps) {
  const [donanteId, setDonanteId] = useState('');
  const [ejercicio, setEjercicio] = useState('');
  const [desde, setDesde] = useState('');
  const [hasta, setHasta] = useState('');
  const [medioPago, setMedioPago] = useState<MedioPago | ''>('');
  const [periodica, setPeriodica] = useState<FiltroPeriodica>('');

  const ejercicios = useMemo(
    () =>
      [...new Set(estado.donaciones.map((d) => derivarEjercicio(d.fecha)))].sort((a, b) => b - a),
    [estado.donaciones],
  );

  const rangoInvalido = desde !== '' && hasta !== '' && desde > hasta;

  const resultado = useMemo(
    () =>
      filtrar(estado.donaciones, {
        donanteId: donanteId || undefined,
        ejercicio: ejercicio ? Number(ejercicio) : undefined,
        desde: desde || undefined,
        hasta: hasta || undefined,
        medioPago: medioPago || undefined,
        periodica: periodica === '' ? undefined : periodica === 'si',
      }),
    [estado.donaciones, donanteId, ejercicio, desde, hasta, medioPago, periodica],
  );

  const { cantidad, totalCentimos } = resumir(resultado);

  function limpiar() {
    setDonanteId('');
    setEjercicio('');
    setDesde('');
    setHasta('');
    setMedioPago('');
    setPeriodica('');
  }

  function nombreDonante(d: Donacion): string {
    if (d.anonimizada || d.donanteId === null) return 'Donante anonimizado';
    return estado.donantes.find((x) => x.id === d.donanteId)?.nombre ?? 'Donante desconocido';
  }

  return (
    <>
      <form aria-label="Filtros del histórico" onSubmit={(e) => e.preventDefault()} noValidate>
        <h2>Filtros</h2>
        <CampoFormulario id="hist-donante" etiqueta="Donante">
          <select value={donanteId} onChange={(e) => setDonanteId(e.target.value)}>
            <option value="">Todos los donantes</option>
            {estado.donantes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </CampoFormulario>

        <CampoFormulario id="hist-ejercicio" etiqueta="Ejercicio">
          <select value={ejercicio} onChange={(e) => setEjercicio(e.target.value)}>
            <option value="">Todos los ejercicios</option>
            {ejercicios.map((e) => (
              <option key={e} value={String(e)}>
                {e}
              </option>
            ))}
          </select>
        </CampoFormulario>

        <CampoFormulario id="hist-desde" etiqueta="Fecha desde">
          <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} />
        </CampoFormulario>

        <CampoFormulario
          id="hist-hasta"
          etiqueta="Fecha hasta"
          error={rangoInvalido ? 'La fecha «hasta» no puede ser anterior a la fecha «desde».' : undefined}
        >
          <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} />
        </CampoFormulario>

        <CampoFormulario id="hist-medio" etiqueta="Medio de pago">
          <select value={medioPago} onChange={(e) => setMedioPago(e.target.value as MedioPago | '')}>
            <option value="">Todos los medios</option>
            {MEDIOS_PAGO.map((m) => (
              <option key={m.valor} value={m.valor}>
                {m.etiqueta}
              </option>
            ))}
          </select>
        </CampoFormulario>

        <CampoFormulario id="hist-periodica" etiqueta="Donación periódica">
          <select value={periodica} onChange={(e) => setPeriodica(e.target.value as FiltroPeriodica)}>
            <option value="">Todas</option>
            <option value="si">Sí</option>
            <option value="no">No</option>
          </select>
        </CampoFormulario>

        <button type="button" onClick={limpiar}>
          Limpiar filtros
        </button>
      </form>

      <section aria-labelledby="titulo-resultados-historico">
        <h2 id="titulo-resultados-historico">Resultados</h2>
        <p role="status" aria-live="polite" aria-atomic="true">
          {cantidad === 1 ? '1 donación' : `${cantidad} donaciones`}, total {formatearEuros(totalCentimos)}.
        </p>
        {cantidad === 0 ? (
          <p>No hay donaciones que coincidan con los filtros seleccionados. Pruebe a cambiarlos o pulse «Limpiar filtros».</p>
        ) : (
          <TablaResponsive<Donacion>
            titulo="Histórico de donaciones"
            filas={resultado}
            idFila={(d) => d.id}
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
                render: (d) => (d.periodica ? `Sí (${etiquetaPeriodicidad(d.periodicidad).toLowerCase()})` : 'No'),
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
        )}
      </section>
    </>
  );
}
