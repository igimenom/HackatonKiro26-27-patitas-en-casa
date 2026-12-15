import type { ReactElement, ReactNode } from 'react';
import { cloneElement } from 'react';

export interface CampoFormularioProps {
  /** Identificador del control; también deriva el id del mensaje de error. */
  id: string;
  etiqueta: string;
  error?: string;
  /** Control único (input, select, textarea). Recibe id, aria-invalid y aria-describedby. */
  children: ReactElement<Record<string, unknown>>;
  ayuda?: ReactNode;
}

export default function CampoFormulario({ id, etiqueta, error, children, ayuda }: CampoFormularioProps) {
  const idError = `error-${id}`;
  const idAyuda = `ayuda-${id}`;
  const describedBy = [ayuda ? idAyuda : null, error ? idError : null].filter(Boolean).join(' ');
  const control = cloneElement(children, {
    id,
    'aria-invalid': error ? 'true' : 'false',
    'aria-describedby': describedBy || undefined,
  });

  return (
    <div className="campo-formulario">
      <label htmlFor={id}>{etiqueta}</label>
      {ayuda ? (
        <p id={idAyuda} className="campo-ayuda">
          {ayuda}
        </p>
      ) : null}
      {control}
      {error ? (
        <p id={idError} role="alert" className="campo-error">
          {error}
        </p>
      ) : null}
    </div>
  );
}
