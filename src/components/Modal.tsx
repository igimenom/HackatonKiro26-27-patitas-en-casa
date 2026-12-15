import { useEffect, useId, useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

export interface ModalProps {
  /** Si es false no se renderiza nada. */
  abierto: boolean;
  titulo: string;
  onCerrar: () => void;
  children: ReactNode;
}

const FOCALIZABLES =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function Modal({ abierto, titulo, onCerrar, children }: ModalProps) {
  const idTitulo = useId();
  const dialogoRef = useRef<HTMLDivElement>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const disparador = document.activeElement as HTMLElement | null;
    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    tituloRef.current?.focus();
    return () => {
      document.body.style.overflow = overflowPrevio;
      if (disparador && document.contains(disparador)) disparador.focus();
    };
  }, [abierto]);

  if (!abierto) return null;

  function alTeclear(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === 'Escape') {
      e.stopPropagation();
      onCerrar();
      return;
    }
    if (e.key !== 'Tab') return;
    const lista = Array.from(dialogoRef.current?.querySelectorAll<HTMLElement>(FOCALIZABLES) ?? []);
    const titulo = tituloRef.current;
    const elementos = titulo ? [titulo, ...lista] : lista;
    if (elementos.length === 0) return;
    const primero = elementos[0];
    const ultimo = elementos[elementos.length - 1];
    const activo = document.activeElement;
    if (e.shiftKey && (activo === primero || !dialogoRef.current?.contains(activo))) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && (activo === ultimo || !dialogoRef.current?.contains(activo))) {
      e.preventDefault();
      primero.focus();
    }
  }

  return (
    <div
      className="modal-fondo"
      data-testid="modal-fondo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
    >
      <div
        ref={dialogoRef}
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        onKeyDown={alTeclear}
      >
        <h2 id={idTitulo} ref={tituloRef} tabIndex={-1}>
          {titulo}
        </h2>
        <div className="modal-cuerpo">{children}</div>
        <div className="modal-acciones">
          <button type="button" onClick={onCerrar}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
