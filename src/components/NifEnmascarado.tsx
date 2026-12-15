import { useState } from 'react';

export interface NifEnmascaradoProps {
  nif: string;
  /** Nombre del donante; se incluye en el aria-label del botón. */
  nombre: string;
}

/** `00000001R` → `***0001*`: últimos 4 caracteres previos al último (control). */
export function enmascararNif(nif: string): string {
  const v = nif.replace(/[\s-]/g, '');
  return `***${v.slice(0, -1).slice(-4)}*`;
}

export default function NifEnmascarado({ nif, nombre }: NifEnmascaradoProps) {
  const [visible, setVisible] = useState(false);
  return (
    <span className="nif-enmascarado">
      <span aria-live="polite">{visible ? nif : enmascararNif(nif)}</span>
      <button
        type="button"
        aria-pressed={visible}
        aria-label={`${visible ? 'Ocultar' : 'Mostrar'} NIF de ${nombre}`}
        onClick={() => setVisible((v) => !v)}
      >
        {visible ? 'Ocultar NIF' : 'Mostrar NIF'}
      </button>
    </span>
  );
}
