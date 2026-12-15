import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import CampoFormulario from './CampoFormulario';
import Modal from './Modal';
import NifEnmascarado, { enmascararNif } from './NifEnmascarado';
import TablaResponsive from './TablaResponsive';

describe('CampoFormulario', () => {
  it('enlaza label, error y atributos ARIA', () => {
    render(
      <CampoFormulario id="nombre" etiqueta="Nombre" error="Obligatorio">
        <input />
      </CampoFormulario>,
    );
    const input = screen.getByLabelText('Nombre');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'error-nombre');
    expect(screen.getByRole('alert')).toHaveTextContent('Obligatorio');
    expect(screen.getByRole('alert')).toHaveAttribute('id', 'error-nombre');
  });

  it('sin error no hay alerta ni describedby', () => {
    render(
      <CampoFormulario id="x" etiqueta="X">
        <input />
      </CampoFormulario>,
    );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByLabelText('X')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByLabelText('X')).not.toHaveAttribute('aria-describedby');
  });
});

function Anfitrion() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)}>
        Abrir
      </button>
      <Modal abierto={abierto} titulo="Aviso" onCerrar={() => setAbierto(false)}>
        <a href="#a">Enlace</a>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('expone el rol dialog, enfoca el título y bloquea el scroll', () => {
    render(<Anfitrion />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    const dialogo = screen.getByRole('dialog', { name: 'Aviso' });
    expect(dialogo).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByRole('heading', { name: 'Aviso' })).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('cierra con Esc, devuelve el foco y restaura el scroll', () => {
    render(<Anfitrion />);
    const disparador = screen.getByRole('button', { name: 'Abrir' });
    disparador.focus();
    fireEvent.click(disparador);
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(disparador).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
  });

  it('cierra con el botón Cerrar y con clic en el fondo', () => {
    render(<Anfitrion />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    fireEvent.mouseDown(screen.getByTestId('modal-fondo'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('atrapa el foco con Tab y Shift+Tab', () => {
    render(<Anfitrion />);
    fireEvent.click(screen.getByRole('button', { name: 'Abrir' }));
    const dialogo = screen.getByRole('dialog');
    const cerrar = screen.getByRole('button', { name: 'Cerrar' });
    cerrar.focus();
    fireEvent.keyDown(dialogo, { key: 'Tab' });
    expect(screen.getByRole('heading', { name: 'Aviso' })).toHaveFocus();
    fireEvent.keyDown(dialogo, { key: 'Tab', shiftKey: true });
    expect(cerrar).toHaveFocus();
  });
});

describe('TablaResponsive', () => {
  it('renderiza celdas con data-label', () => {
    const onFila = vi.fn((f: { id: string; n: string }) => f.id);
    render(
      <TablaResponsive
        titulo="Donantes"
        columnas={[{ clave: 'n', titulo: 'Nombre' }]}
        filas={[{ id: '1', n: 'Ana' }]}
        idFila={onFila}
      />,
    );
    expect(screen.getByRole('table', { name: 'Donantes' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Ana' })).toHaveAttribute('data-label', 'Nombre');
  });
});

describe('NifEnmascarado', () => {
  it('enmascara y alterna con aria-pressed', () => {
    expect(enmascararNif('00000001R')).toBe('***0001*');
    render(<NifEnmascarado nif="00000001R" nombre="Ana Pérez" />);
    expect(screen.getByText('***0001*')).toBeInTheDocument();
    const boton = screen.getByRole('button', { name: 'Mostrar NIF de Ana Pérez' });
    expect(boton).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(boton);
    expect(screen.getByText('00000001R')).toHaveAttribute('aria-live', 'polite');
    expect(screen.getByRole('button', { name: 'Ocultar NIF de Ana Pérez' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });
});
