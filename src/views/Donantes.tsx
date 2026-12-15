import type { Donante, EstadoApp } from '../models';
import NifEnmascarado from '../components/NifEnmascarado';
import TablaResponsive from '../components/TablaResponsive';
import AltaDonante from './AltaDonante';

export interface DonantesProps {
  estado: EstadoApp;
  onEstadoCambiado: (estado: EstadoApp) => void;
  onVerFicha: (donanteId: string) => void;
}

/** Listado de donantes (NIF enmascarado) sobre el formulario de alta. */
export default function Donantes({ estado, onEstadoCambiado, onVerFicha }: DonantesProps) {
  return (
    <>
      <section aria-labelledby="titulo-listado-donantes">
        <h2 id="titulo-listado-donantes">Listado de donantes</h2>
        <TablaResponsive<Donante>
          titulo="Listado de donantes"
          filas={estado.donantes}
          idFila={(d) => d.id}
          vacio="Todavía no hay donantes registrados. Puede dar de alta el primero con el formulario siguiente."
          columnas={[
            { clave: 'nombre', titulo: 'Nombre' },
            {
              clave: 'tipo',
              titulo: 'Tipo',
              render: (d) => (d.tipo === 'fisica' ? 'Persona física' : 'Persona jurídica'),
            },
            {
              clave: 'nif',
              titulo: 'NIF/CIF',
              render: (d) => <NifEnmascarado nif={d.nif} nombre={d.nombre} />,
            },
            {
              clave: 'acciones',
              titulo: 'Acciones',
              render: (d) => (
                <button type="button" aria-label={`Ver ficha de ${d.nombre}`} onClick={() => onVerFicha(d.id)}>
                  Ver ficha
                </button>
              ),
            },
          ]}
        />
      </section>
      <AltaDonante estado={estado} onEstadoCambiado={onEstadoCambiado} />
    </>
  );
}
