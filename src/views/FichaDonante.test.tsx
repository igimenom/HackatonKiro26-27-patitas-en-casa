import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import FichaDonante from './FichaDonante';
import { CLAVE_ESTADO, crearEstadoVacio } from '../services/storageService';
import type { EstadoApp } from '../models';

function crearEstado(): EstadoApp {
  const estado = crearEstadoVacio();
  estado.donantes = [
    {
      id: 'd1', tipo: 'fisica', nombre: 'Ana Pérez', nif: '00000001R', domicilioFiscal: 'Calle Secreta 7',
      consentimiento: { aceptado: true, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
    },
  ];
  estado.donaciones = [
    { id: 'a', donanteId: 'd1', fecha: '2024-05-01', importeCentimos: 1000, medioPago: 'bizum', periodica: false, anonimizada: false },
  ];
  return estado;
}

describe('FichaDonante', () => {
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

  it('muestra los datos y no revela el NIF completo', () => {
    const { container } = render(
      <FichaDonante estado={crearEstado()} donanteId="d1" onEstadoCambiado={vi.fn()} onVolver={vi.fn()} />,
    );
    expect(screen.getByText('Ana Pérez')).toBeInTheDocument();
    expect(screen.getByText('Calle Secreta 7')).toBeInTheDocument();
    expect(container.innerHTML).not.toContain('00000001R');
    expect(screen.getByRole('button', { name: 'Descargar mis datos (JSON)' })).toBeInTheDocument();
  });

  it('pide confirmación en un diálogo y elimina al confirmar', () => {
    const onEstadoCambiado = vi.fn();
    const onVolver = vi.fn();
    render(<FichaDonante estado={crearEstado()} donanteId="d1" onEstadoCambiado={onEstadoCambiado} onVolver={onVolver} />);
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar registro' }));
    expect(screen.getByRole('dialog', { name: 'Eliminar registro' })).toBeInTheDocument();
    expect(onEstadoCambiado).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Confirmar eliminación' }));
    const nuevo = onEstadoCambiado.mock.calls[0][0] as EstadoApp;
    expect(nuevo.donantes).toHaveLength(0);
    expect(nuevo.donaciones[0]).toMatchObject({ donanteId: null, anonimizada: true });
    const guardado = window.localStorage.getItem(CLAVE_ESTADO) ?? '';
    expect(guardado).not.toContain('Ana Pérez');
    expect(guardado).not.toContain('00000001R');
    expect(onVolver).toHaveBeenCalled();
  });

  it('cancelar el diálogo no elimina nada', () => {
    const onEstadoCambiado = vi.fn();
    render(<FichaDonante estado={crearEstado()} donanteId="d1" onEstadoCambiado={onEstadoCambiado} onVolver={vi.fn()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar registro' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onEstadoCambiado).not.toHaveBeenCalled();
  });
});
