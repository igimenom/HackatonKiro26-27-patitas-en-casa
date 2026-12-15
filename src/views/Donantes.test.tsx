import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Donantes from './Donantes';
import { crearEstadoVacio } from '../services/storageService';
import type { EstadoApp } from '../models';

function estadoConDonante(): EstadoApp {
  const estado = crearEstadoVacio();
  estado.donantes = [
    {
      id: 'd1',
      tipo: 'fisica',
      nombre: 'Ana Pérez',
      nif: '00000001R',
      domicilioFiscal: 'Calle 1',
      consentimiento: { aceptado: true, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
    },
  ];
  return estado;
}

describe('Donantes', () => {
  it('muestra un mensaje si no hay donantes y el formulario de alta', () => {
    render(<Donantes estado={crearEstadoVacio()} onEstadoCambiado={vi.fn()} onVerFicha={vi.fn()} />);
    expect(screen.getByText(/Todavía no hay donantes/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar donante' })).toBeInTheDocument();
  });

  it('lista el donante con NIF enmascarado y sin el NIF completo en el DOM', () => {
    const { container } = render(<Donantes estado={estadoConDonante()} onEstadoCambiado={vi.fn()} onVerFicha={vi.fn()} />);
    expect(screen.getByRole('table', { name: 'Listado de donantes' })).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('***0001*')).toBeInTheDocument();
    expect(container.innerHTML).not.toContain('00000001R');
  });

  it('revela el NIF completo al pulsar y lo oculta de nuevo', () => {
    const { container } = render(<Donantes estado={estadoConDonante()} onEstadoCambiado={vi.fn()} onVerFicha={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar NIF de Ana Pérez' }));
    expect(screen.getByText('00000001R')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar NIF de Ana Pérez' }));
    expect(container.innerHTML).not.toContain('00000001R');
  });

  it('abre la ficha del donante con «Ver ficha»', () => {
    const onVerFicha = vi.fn();
    render(<Donantes estado={estadoConDonante()} onEstadoCambiado={vi.fn()} onVerFicha={onVerFicha} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ver ficha de Ana Pérez' }));
    expect(onVerFicha).toHaveBeenCalledWith('d1');
  });

  it('coloca el listado encima del formulario', () => {
    render(<Donantes estado={estadoConDonante()} onEstadoCambiado={vi.fn()} onVerFicha={vi.fn()} />);
    const tabla = screen.getByRole('table');
    const boton = screen.getByRole('button', { name: 'Registrar donante' });
    expect(tabla.compareDocumentPosition(boton) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
