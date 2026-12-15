import type { ReactNode } from 'react';

export interface ColumnaTabla<T> {
  clave: string;
  titulo: string;
  /** Contenido de la celda; por defecto, `fila[clave]`. */
  render?: (fila: T) => ReactNode;
}

export interface TablaResponsiveProps<T> {
  /** Nombre accesible de la tabla. */
  titulo: string;
  columnas: readonly ColumnaTabla<T>[];
  filas: readonly T[];
  idFila: (fila: T) => string;
  vacio?: string;
}

/**
 * Tabla semántica. Por debajo de 640 px el CSS muestra cada fila como tarjeta y
 * cada celda antepone su `data-label`. Los roles explícitos conservan la semántica.
 */
export default function TablaResponsive<T>({ titulo, columnas, filas, idFila, vacio }: TablaResponsiveProps<T>) {
  if (filas.length === 0 && vacio) return <p>{vacio}</p>;
  return (
    <table className="tabla-responsive" role="table" aria-label={titulo}>
      <thead role="rowgroup">
        <tr role="row">
          {columnas.map((c) => (
            <th key={c.clave} role="columnheader" scope="col">
              {c.titulo}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {filas.map((fila) => (
          <tr key={idFila(fila)} role="row">
            {columnas.map((c) => (
              <td key={c.clave} role="cell" data-label={c.titulo}>
                {c.render ? c.render(fila) : String((fila as Record<string, unknown>)[c.clave] ?? '')}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
