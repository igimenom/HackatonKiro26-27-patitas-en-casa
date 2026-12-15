import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import AltaDonante from './AltaDonante';
import { CLAVE_ESTADO, crearEstadoVacio } from '../services/storageService';
import { VERSION_POLITICA } from '../legal/politicaPrivacidad';
import type { EstadoApp } from '../models';

function rellenar(nif = '00000001R') {
  fireEvent.change(screen.getByLabelText('Nombre y apellidos'), { target: { value: 'Ana Prueba' } });
  fireEvent.change(screen.getByLabelText('NIF/CIF'), { target: { value: nif } });
  fireEvent.change(screen.getByLabelText('Domicilio fiscal'), { target: { value: 'Calle 1' } });
}

describe('AltaDonante', () => {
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

  it('muestra la capa informativa y el checkbox desmarcado por defecto', () => {
    render(<AltaDonante estado={crearEstadoVacio()} onEstadoCambiado={vi.fn()} />);
    expect(screen.getByText(/Responsable:/)).toBeInTheDocument();
    expect(screen.getByText(/Finalidad:/)).toBeInTheDocument();
    expect(screen.getByText(/Derechos:/)).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /consiento/ })).not.toBeChecked();
  });

  it('rechaza sin consentimiento con error accesible y no guarda', () => {
    const alCambiar = vi.fn();
    render(<AltaDonante estado={crearEstadoVacio()} onEstadoCambiado={alCambiar} />);
    rellenar();
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donante' }));
    const casilla = screen.getByRole('checkbox', { name: /consiento/ });
    expect(casilla).toHaveAttribute('aria-invalid', 'true');
    expect(casilla).toHaveFocus();
    expect(casilla).toHaveAccessibleDescription(/Debe aceptar/);
    expect(alCambiar).not.toHaveBeenCalled();
    expect(window.localStorage.getItem(CLAVE_ESTADO)).toBeNull();
  });

  it('abre la Política de Privacidad en un Modal', () => {
    render(<AltaDonante estado={crearEstadoVacio()} onEstadoCambiado={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Política de Privacidad' }));
    expect(screen.getByRole('dialog', { name: 'Política de Privacidad' })).toBeInTheDocument();
  });

  it('guarda el donante con consentimiento, versión y fecha ISO', () => {
    const alCambiar = vi.fn();
    render(<AltaDonante estado={crearEstadoVacio()} onEstadoCambiado={alCambiar} />);
    rellenar();
    fireEvent.click(screen.getByRole('checkbox', { name: /consiento/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donante' }));
    expect(screen.getByRole('status')).toHaveTextContent('registrado correctamente');
    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_ESTADO)!) as EstadoApp;
    expect(guardado.donantes).toHaveLength(1);
    const c = guardado.donantes[0].consentimiento;
    expect(c.aceptado).toBe(true);
    expect(c.versionPolitica).toBe(VERSION_POLITICA);
    expect(new Date(c.fechaHora).toISOString()).toBe(c.fechaHora);
    expect(alCambiar).toHaveBeenCalledOnce();
  });

  it('detecta NIF duplicado y NIF inválido', () => {
    const estado = crearEstadoVacio();
    estado.donantes.push({
      id: 'd-1',
      tipo: 'fisica',
      nombre: 'Elena',
      nif: '00000001R',
      domicilioFiscal: 'X',
      consentimiento: { aceptado: true, fechaHora: new Date().toISOString(), versionPolitica: 'v' },
    });
    render(<AltaDonante estado={estado} onEstadoCambiado={vi.fn()} />);
    rellenar('00000001r');
    fireEvent.click(screen.getByRole('checkbox', { name: /consiento/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donante' }));
    expect(screen.getByLabelText('NIF/CIF')).toHaveAccessibleDescription(/Ya existe/);
    fireEvent.change(screen.getByLabelText('NIF/CIF'), { target: { value: '00000001A' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donante' }));
    expect(screen.getByLabelText('NIF/CIF')).toHaveAccessibleDescription(/no es válido/);
  });
});
