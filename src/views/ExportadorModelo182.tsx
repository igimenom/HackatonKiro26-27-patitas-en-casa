import { useMemo, useState } from 'react';
import type { EstadoApp } from '../models';
import CampoFormulario from '../components/CampoFormulario';
import NifEnmascarado from '../components/NifEnmascarado';
import TablaResponsive from '../components/TablaResponsive';
import { derivarEjercicio, formatearEuros } from '../services/donacionService';
import { construirRegistros, serializarCsv, type RegistroModelo182 } from '../services/modelo182Service';

export interface ExportadorModelo182Props {
  estado: EstadoApp;
}

const EJERCICIOS_BASE = [2024, 2025, 2026];

/** Exportación de apoyo al Modelo 182 en CSV (R-F3-02). */
export default function ExportadorModelo182({ estado }: ExportadorModelo182Props) {
  const ejercicios = useMemo(
    () =>
      [...new Set([...EJERCICIOS_BASE, ...estado.donaciones.map((d) => derivarEjercicio(d.fecha))])].sort(
        (a, b) => b - a,
      ),
    [estado.donaciones],
  );
  const [ejercicio, setEjercicio] = useState(String(ejercicios[0]));

  const registros = useMemo(
    () => construirRegistros(estado, Number(ejercicio)),
    [estado, ejercicio],
  );
  const totalCentimos = registros.reduce((suma, r) => suma + r.importeCentimos, 0);

  function descargar() {
    const blob = new Blob([serializarCsv(registros)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `modelo182-${ejercicio}.csv`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <p role="note">
        <strong>Formato de apoyo, no oficial.</strong> Este CSV sirve para preparar los datos del Modelo 182. No es
        el fichero oficial de la AEAT, que utiliza registros de longitud fija. El archivo descargado contiene los
        NIF completos de los donantes; trátelo conforme al RGPD.
      </p>

      <form aria-label="Datos de la exportación" onSubmit={(e) => e.preventDefault()} noValidate>
        <CampoFormulario id="m182-ejercicio" etiqueta="Ejercicio">
          <select value={ejercicio} onChange={(e) => setEjercicio(e.target.value)}>
            {ejercicios.map((e) => (
              <option key={e} value={String(e)}>
                {e}
              </option>
            ))}
          </select>
        </CampoFormulario>
      </form>

      <section aria-labelledby="titulo-vista-previa-182">
        <h2 id="titulo-vista-previa-182">Vista previa</h2>
        <p role="status" aria-live="polite">
          {registros.length === 0
            ? `No hay registros para el ejercicio ${ejercicio}.`
            : `${registros.length} ${registros.length === 1 ? 'registro' : 'registros'} · Total de importes: ${formatearEuros(totalCentimos)}`}
        </p>
        <TablaResponsive<RegistroModelo182>
          titulo={`Registros del Modelo 182 del ejercicio ${ejercicio}`}
          filas={registros}
          idFila={(r) => `${r.ejercicio}-${r.nifDonante}`}
          columnas={[
            {
              clave: 'nif',
              titulo: 'NIF',
              render: (r) => <NifEnmascarado nif={r.nifDonante} nombre={r.nombreRazonSocial} />,
            },
            { clave: 'nombre', titulo: 'Nombre o razón social', render: (r) => r.nombreRazonSocial },
            { clave: 'naturaleza', titulo: 'Naturaleza', render: (r) => r.naturaleza },
            { clave: 'importe', titulo: 'Importe', render: (r) => formatearEuros(r.importeCentimos) },
            { clave: 'porcentaje', titulo: 'Deducción', render: (r) => (r.porcentajeDeduccion ? `${r.porcentajeDeduccion} %` : '—') },
            { clave: 'recurrente', titulo: 'Recurrente', render: (r) => (r.recurrente ? 'Sí' : 'No') },
          ]}
        />
      </section>

      <button type="button" onClick={descargar} disabled={registros.length === 0}>
        {`Descargar modelo182-${ejercicio}.csv`}
      </button>
    </>
  );
}
