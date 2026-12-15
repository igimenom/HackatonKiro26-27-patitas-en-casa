import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Donaciones from './Donaciones';
import { CLAVE_ESTADO, crearEstadoVacio } from '../services/storageService';
import type { EstadoApp } from '../models';

function estadoBase(): EstadoApp {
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

function rellenar(importe: string, fecha: string, donante = 'd1') {
  fireEvent.change(screen.getByLabelText('Donante'), { target: { value: donante } });
  fireEvent.change(screen.getByLabelText('Fecha de recepción'), { target: { value: fecha } });
  fireEvent.change(screen.getByLabelText('Importe en euros'), { target: { value: importe } });
}

describe('Donaciones', () => {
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

  it('muestra mensaje sin donaciones y los 5 medios de pago', () => {
    render(<Donaciones estado={estadoBase()} onEstadoCambiado={vi.fn()} />);
    expect(screen.getByText(/Todavía no hay donaciones/)).toBeInTheDocument();
    expect(screen.getAllByRole('option', { name: /Transferencia|Tarjeta|Bizum|Domiciliación|Efectivo/ })).toHaveLength(5);
  });

  it('muestra el aviso de efectivo sin bloquear el registro', () => {
    const alCambiar = vi.fn();
    render(<Donaciones estado={estadoBase()} onEstadoCambiado={alCambiar} />);
    expect(screen.queryByText(/Aviso informativo/)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Medio de pago'), { target: { value: 'efectivo' } });
    expect(screen.getByText(/Aviso informativo/)).toBeInTheDocument();
    rellenar('20', '2024-05-01');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(alCambiar).toHaveBeenCalledTimes(1);
  });

  it.each([['0'], ['-3'], ['1,234'], ['abc']])('rechaza el importe «%s»', (importe) => {
    const alCambiar = vi.fn();
    render(<Donaciones estado={estadoBase()} onEstadoCambiado={alCambiar} />);
    rellenar(importe, '2024-05-01');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getAllByText(/mayor que 0/).length).toBeGreaterThan(0);
    expect(alCambiar).not.toHaveBeenCalled();
  });

  it('rechaza una fecha futura', () => {
    const alCambiar = vi.fn();
    render(<Donaciones estado={estadoBase()} onEstadoCambiado={alCambiar} />);
    rellenar('10', '2999-01-01');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getAllByText(/posterior a hoy/).length).toBeGreaterThan(0);
    expect(alCambiar).not.toHaveBeenCalled();
  });

  it('exige donante', () => {
    render(<Donaciones estado={estadoBase()} onEstadoCambiado={vi.fn()} />);
    rellenar('10', '2024-05-01', '');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getAllByText('Seleccione un donante.').length).toBeGreaterThan(0);
  });

  it('registra la donación con importe en céntimos y la lista', () => {
    const alCambiar = vi.fn();
    render(<Donaciones estado={estadoBase()} onEstadoCambiado={alCambiar} />);
    rellenar('25,50', '2024-05-01');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getByRole('status')).toHaveTextContent('registrada correctamente');
    const nuevo: EstadoApp = alCambiar.mock.calls[0][0];
    expect(nuevo.donaciones).toHaveLength(1);
    expect(nuevo.donaciones[0]).toMatchObject({ donanteId: 'd1', importeCentimos: 2550, medioPago: 'transferencia' });
    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_ESTADO)!) as EstadoApp;
    expect(guardado.donaciones[0].importeCentimos).toBe(2550);
  });

  it('ofrece «Ver certificado» por donación cuando se proporciona el manejador', () => {
    const estado = estadoBase();
    estado.donaciones = [
      { id: 'x', donanteId: 'd1', fecha: '2024-05-01', importeCentimos: 2550, medioPago: 'bizum', periodica: false, anonimizada: false },
    ];
    const alVer = vi.fn();
    render(<Donaciones estado={estado} onEstadoCambiado={vi.fn()} onVerCertificado={alVer} />);
    fireEvent.click(screen.getByRole('button', { name: /Ver certificado/ }));
    expect(alVer).toHaveBeenCalledWith('x');
  });

  it('muestra la periodicidad solo si se marca la donación periódica y la exige', () => {
    const alCambiar = vi.fn();
    render(<Donaciones estado={estadoBase()} onEstadoCambiado={alCambiar} />);
    expect(screen.getByText(/no determina la recurrencia fiscal/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Periodicidad')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Donación periódica'));
    rellenar('20', '2024-05-01');
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getAllByText(/Seleccione la periodicidad/).length).toBeGreaterThan(0);
    expect(alCambiar).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Periodicidad'), { target: { value: 'trimestral' } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    const nuevo: EstadoApp = alCambiar.mock.calls[0][0];
    expect(nuevo.donaciones[0]).toMatchObject({ periodica: true, periodicidad: 'trimestral' });
  });

  it('muestra la marca en el listado y permite editarla', () => {
    const estado = estadoBase();
    estado.donaciones = [
      { id: 'x', donanteId: 'd1', fecha: '2024-05-01', importeCentimos: 2550, medioPago: 'bizum', periodica: true, periodicidad: 'mensual', anonimizada: false },
    ];
    const alCambiar = vi.fn();
    render(<Donaciones estado={estado} onEstadoCambiado={alCambiar} />);
    expect(screen.getByText('Sí (mensual)', { selector: 'td' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Editar marca periódica/ }));
    fireEvent.change(screen.getByLabelText('Periodicidad'), { target: { value: 'anual' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar marca' }));
    const nuevo: EstadoApp = alCambiar.mock.calls[0][0];
    expect(nuevo.donaciones[0]).toMatchObject({ periodica: true, periodicidad: 'anual' });
    expect(screen.getByText(/conservan su código/)).toBeInTheDocument();
  });

  it('lista las donaciones existentes', () => {
    const estado = estadoBase();
    estado.donaciones = [
      { id: 'x', donanteId: 'd1', fecha: '2024-05-01', importeCentimos: 2550, medioPago: 'bizum', periodica: false, anonimizada: false },
    ];
    render(<Donaciones estado={estado} onEstadoCambiado={vi.fn()} />);
    expect(screen.getByRole('table', { name: 'Listado de donaciones' })).toBeInTheDocument();
    expect(screen.getByText('01/05/2024')).toBeInTheDocument();
    expect(screen.getByText('Bizum', { selector: 'td' })).toBeInTheDocument();
    expect(screen.getByText('Ana Pérez', { selector: 'td' })).toBeInTheDocument();
  });
});
