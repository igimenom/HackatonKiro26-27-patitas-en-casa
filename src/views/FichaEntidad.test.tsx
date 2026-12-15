import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FichaEntidad, { validarEntidad } from './FichaEntidad';
import { CLAVE_ESTADO, crearEstadoVacio } from '../services/storageService';

describe('FichaEntidad', () => {
  beforeEach(() => {
    const mapa = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => mapa.get(k) ?? null,
        setItem: (k: string, v: string) => void mapa.set(k, String(v)),
        removeItem: (k: string) => void mapa.delete(k),
        clear: () => mapa.clear(),
      },
    });
  });

  it('valida campos obligatorios y NIF', () => {
    expect(Object.keys(validarEntidad(crearEstadoVacio().entidad))).toEqual([
      'denominacion',
      'nif',
      'domicilioFiscal',
    ]);
    const e = { denominacion: 'X', nif: 'ABC', domicilioFiscal: 'Y', acogidaLey49: true };
    expect(validarEntidad(e).nif).toBeDefined();
    expect(validarEntidad({ ...e, nif: 'G00000001' })).toEqual({});
  });

  it('con errores enfoca el primer campo inválido y muestra el resumen', () => {
    render(<FichaEntidad estado={crearEstadoVacio()} onEstadoCambiado={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByLabelText('Denominación')).toHaveFocus();
    expect(screen.getByLabelText('Denominación')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText(/campos con errores/)).toBeInTheDocument();
    expect(window.localStorage.getItem(CLAVE_ESTADO)).toBeNull();
  });

  it('avisa si la casilla está desmarcada', () => {
    render(<FichaEntidad estado={crearEstadoVacio()} onEstadoCambiado={vi.fn()} />);
    expect(screen.getByText(/no se pueden emitir certificados/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText(/Ley 49\/2002/));
    expect(screen.queryByText(/no se pueden emitir certificados/)).not.toBeInTheDocument();
  });

  it('guarda, notifica y confirma con role="status"', () => {
    const alCambiar = vi.fn();
    render(<FichaEntidad estado={crearEstadoVacio()} onEstadoCambiado={alCambiar} />);
    fireEvent.change(screen.getByLabelText('Denominación'), { target: { value: 'Patitas' } });
    fireEvent.change(screen.getByLabelText('NIF'), { target: { value: 'G00000001' } });
    fireEvent.change(screen.getByLabelText('Domicilio fiscal'), { target: { value: 'Calle 1' } });
    fireEvent.click(screen.getByLabelText(/Ley 49\/2002/));
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByRole('status')).toHaveTextContent('guardados correctamente');
    expect(alCambiar).toHaveBeenCalledOnce();
    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_ESTADO)!);
    expect(guardado.entidad).toEqual({
      denominacion: 'Patitas',
      nif: 'G00000001',
      domicilioFiscal: 'Calle 1',
      acogidaLey49: true,
    });
  });
});
