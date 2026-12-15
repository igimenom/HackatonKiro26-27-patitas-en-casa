import { useMemo, useState } from 'react';
import type { EstadoApp } from '../models';
import CampoFormulario from '../components/CampoFormulario';
import { derivarEjercicio, formatearEuros, parsearImporte } from '../services/donacionService';
import { calcularDeduccion, esRecurrente, importeAnual } from '../services/irpfService';
import { validarImporte } from '../services/validacionService';

export interface SimuladorIrpfProps {
  estado: EstadoApp;
}

type Modo = 'donante' | 'libre';

const EJERCICIOS_BASE = [2024, 2025, 2026];

/** Simulador orientativo de la deducción del IRPF por donativos (R-F3-01). */
export default function SimuladorIrpf({ estado }: SimuladorIrpfProps) {
  const [modo, setModo] = useState<Modo>('donante');
  const [donanteId, setDonanteId] = useState('');
  const [ejercicio, setEjercicio] = useState('');
  const [importeTexto, setImporteTexto] = useState('');

  const ejercicios = useMemo(
    () =>
      [...new Set([...EJERCICIOS_BASE, ...estado.donaciones.map((d) => derivarEjercicio(d.fecha))])].sort(
        (a, b) => b - a,
      ),
    [estado.donaciones],
  );

  const donante = estado.donantes.find((d) => d.id === donanteId);
  const anio = ejercicio ? Number(ejercicio) : undefined;
  const esJuridica = donante?.tipo === 'juridica';

  let errorImporte: string | undefined;
  let importeLibre = Number.NaN;
  if (modo === 'libre' && importeTexto.trim() !== '') {
    importeLibre = parsearImporte(importeTexto);
    if (!validarImporte(importeLibre)) {
      errorImporte = 'Introduzca un importe mayor que 0 con un máximo de 2 decimales, por ejemplo 400,00.';
    }
  }

  const calculo = useMemo(() => {
    if (esJuridica) return null;
    let importeCentimos: number;
    if (modo === 'donante') {
      if (!donante || anio === undefined) return null;
      importeCentimos = importeAnual(estado.donaciones, donante.id, anio);
    } else {
      if (!Number.isFinite(importeLibre) || !validarImporte(importeLibre)) return null;
      importeCentimos = Math.round(importeLibre * 100);
    }
    const puedeEvaluarRecurrencia = donante !== undefined && anio !== undefined;
    const recurrente = puedeEvaluarRecurrencia ? esRecurrente(estado.donaciones, donante.id, anio) : false;
    return { importeCentimos, puedeEvaluarRecurrencia, resultado: calcularDeduccion(importeCentimos, recurrente) };
  }, [esJuridica, modo, donante, anio, estado.donaciones, importeLibre]);

  function mensajeResultado() {
    if (esJuridica) {
      return (
        <p>
          El simulador está pensado para personas físicas (IRPF). {donante?.nombre} es una persona jurídica, por lo
          que no se calcula la deducción.
        </p>
      );
    }
    if (modo === 'donante' && (!donante || anio === undefined)) {
      return <p>Seleccione un donante y un ejercicio para ver la simulación.</p>;
    }
    if (modo === 'libre' && !calculo) {
      return <p>Introduzca un importe válido para ver la simulación.</p>;
    }
    if (!calculo) return null;
    const { importeCentimos, puedeEvaluarRecurrencia, resultado: r } = calculo;
    const sinExceso = r.excesoCentimos === 0;
    return (
      <>
        <p>
          Importe simulado: <strong>{formatearEuros(importeCentimos)}</strong>
          {modo === 'donante' && donante ? ` (donaciones de ${donante.nombre} en ${anio})` : ''}.
        </p>
        {modo === 'donante' && importeCentimos === 0 ? (
          <p>El donante no tiene donaciones registradas en ese ejercicio.</p>
        ) : null}
        <dl>
          <dt>Base al 80 %</dt>
          <dd>
            {formatearEuros(r.baseCentimos)} → {formatearEuros(r.deduccionBaseCentimos)}
          </dd>
          <dt>Exceso sobre 250 €</dt>
          <dd>{formatearEuros(r.excesoCentimos)}</dd>
          <dt>Porcentaje aplicado al exceso</dt>
          <dd>{sinExceso ? 'No aplica (sin exceso)' : `${Math.round(r.porcentajeExceso * 100)} %`}</dd>
          <dt>Deducción del exceso</dt>
          <dd>{formatearEuros(r.deduccionExcesoCentimos)}</dd>
          <dt>Deducción total</dt>
          <dd>
            <strong>{formatearEuros(r.deduccionTotalCentimos)}</strong>
          </dd>
          <dt>Recurrencia</dt>
          <dd>{sinExceso ? 'No se evalúa' : r.recurrente ? 'Sí' : 'No'}</dd>
        </dl>
        <p>{r.explicacion}</p>
        {!sinExceso && !puedeEvaluarRecurrencia ? (
          <p>
            Sin donante y ejercicio no se puede evaluar la recurrencia; se aplica el 40 %. Elija un donante y un
            ejercicio para tener en cuenta su histórico.
          </p>
        ) : null}
        {!sinExceso && puedeEvaluarRecurrencia && !r.recurrente ? (
          <p>
            Para la recurrencia, los importes anuales de {anio! - 2} y {anio! - 1} deben ser mayores que 0 y cumplir
            importe({anio! - 2}) ≤ importe({anio! - 1}) ≤ importe({anio}).
          </p>
        ) : null}
      </>
    );
  }

  return (
    <>
      <p role="note">
        <strong>Simulación sin validez fiscal.</strong> Los resultados son orientativos y no sustituyen a la
        declaración de la renta ni al asesoramiento fiscal.
      </p>

      <form aria-label="Datos de la simulación" onSubmit={(e) => e.preventDefault()} noValidate>
        <fieldset>
          <legend>Origen del importe</legend>
          <label>
            <input type="radio" name="modo-simulador" checked={modo === 'donante'} onChange={() => setModo('donante')} />{' '}
            Donaciones registradas del donante
          </label>
          <label>
            <input type="radio" name="modo-simulador" checked={modo === 'libre'} onChange={() => setModo('libre')} />{' '}
            Importe libre
          </label>
        </fieldset>

        <CampoFormulario
          id="sim-donante"
          etiqueta={modo === 'libre' ? 'Donante (opcional, para evaluar la recurrencia)' : 'Donante'}
        >
          <select value={donanteId} onChange={(e) => setDonanteId(e.target.value)}>
            <option value="">{modo === 'libre' ? 'Sin donante (sin recurrencia)' : 'Seleccione un donante'}</option>
            {estado.donantes.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </select>
        </CampoFormulario>

        <CampoFormulario id="sim-ejercicio" etiqueta="Ejercicio">
          <select value={ejercicio} onChange={(e) => setEjercicio(e.target.value)}>
            <option value="">Seleccione un ejercicio</option>
            {ejercicios.map((e) => (
              <option key={e} value={String(e)}>
                {e}
              </option>
            ))}
          </select>
        </CampoFormulario>

        {modo === 'libre' ? (
          <CampoFormulario id="sim-importe" etiqueta="Importe en euros" error={errorImporte}>
            <input type="text" inputMode="decimal" value={importeTexto} onChange={(e) => setImporteTexto(e.target.value)} />
          </CampoFormulario>
        ) : null}
      </form>

      <section aria-labelledby="titulo-resultado-simulacion">
        <h2 id="titulo-resultado-simulacion">Resultado</h2>
        <div role="status" aria-live="polite" aria-atomic="true">
          {mensajeResultado()}
        </div>
      </section>
    </>
  );
}
