import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Historico from './Historico';
import { crearEstadoVacio } from '../services/storageService';
import type { EstadoApp } from '../models';

function estadoBase(): EstadoApp {
  const estado = crearEstadoVacio();
  const consentimiento = { aceptado: true as const, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' };
  estado.donantes = [
    { id: 'd1', tipo: 'fisica', nombre: 'Ana Pérez', nif: '00000001R', domicilioFiscal: 'Calle 1', consentimiento },
    { id: 'd2', tipo: 'fisica', nombre: 'Luis Gil', nif: '00000002W', domicilioFiscal: 'Calle 2', consentimiento },
  ];
  estado.donaciones = [
    { id: 'a', donanteId: 'd1', fecha: '2025-03-14', importeCentimos: 30000, medioPago: 'transferencia', periodica: false, anonimizada: false },
    { id: 'b', donanteId: 'd1', fecha: '2026-03-13', importeCentimos: 40000, medioPago: 'tarjeta', periodica: false, anonimizada: false },
    { id: 'c', donanteId: 'd2', fecha: '2026-05-18', importeCentimos: 40000, medioPago: 'transferencia', periodica: true, periodicidad: 'anual', anonimizada: false },
  ];
  return estado;
}

const resumen = () => screen.getByRole('status');

describe('Historico', () => {
  it('muestra todas las donaciones y un resumen aria-live con número y total', () => {
    render(<Historico estado={estadoBase()} />);
    expect(resumen()).toHaveAttribute('aria-live', 'polite');
    expect(resumen()).toHaveTextContent('3 donaciones');
    expect(resumen()).toHaveTextContent(/1\.?100,00\s€/);
    expect(screen.getAllByRole('row')).toHaveLength(4);
  });

  it('todos los filtros tienen etiqueta visible', () => {
    render(<Historico estado={estadoBase()} />);
    for (const n of ['Donante', 'Ejercicio', 'Fecha desde', 'Fecha hasta', 'Medio de pago', 'Donación periódica']) {
      expect(screen.getByLabelText(n)).toBeInTheDocument();
    }
  });

  it('combina filtros y actualiza el resumen', () => {
    render(<Historico estado={estadoBase()} />);
    fireEvent.change(screen.getByLabelText('Ejercicio'), { target: { value: '2026' } });
    fireEvent.change(screen.getByLabelText('Medio de pago'), { target: { value: 'transferencia' } });
    fireEvent.change(screen.getByLabelText('Donación periódica'), { target: { value: 'si' } });
    expect(resumen()).toHaveTextContent('1 donación, total');
    expect(resumen()).toHaveTextContent(/400,00\s€/);
    expect(screen.getByRole('table', { name: 'Histórico de donaciones' })).toHaveTextContent('Luis Gil');
  });

  it('filtra por donante y rango de fechas', () => {
    render(<Historico estado={estadoBase()} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd1' } });
    fireEvent.change(screen.getByLabelText('Fecha desde'), { target: { value: '2026-01-01' } });
    fireEvent.change(screen.getByLabelText('Fecha hasta'), { target: { value: '2026-12-31' } });
    expect(resumen()).toHaveTextContent('1 donación, total');
    expect(screen.getByRole('table')).toHaveTextContent('13/03/2026');
  });

  it('muestra mensaje explícito sin resultados y «Limpiar filtros» restablece la vista', () => {
    render(<Historico estado={estadoBase()} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd1' } });
    fireEvent.change(screen.getByLabelText('Medio de pago'), { target: { value: 'efectivo' } });
    expect(screen.getByText(/No hay donaciones que coincidan/)).toBeInTheDocument();
    expect(resumen()).toHaveTextContent('0 donaciones');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.queryByText(/No hay donaciones que coincidan/)).not.toBeInTheDocument();
    expect(resumen()).toHaveTextContent('3 donaciones');
    expect(screen.getByLabelText('Donante')).toHaveValue('');
  });

  it('avisa si el rango de fechas está invertido', () => {
    render(<Historico estado={estadoBase()} />);
    fireEvent.change(screen.getByLabelText('Fecha desde'), { target: { value: '2026-06-01' } });
    fireEvent.change(screen.getByLabelText('Fecha hasta'), { target: { value: '2026-01-01' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/no puede ser anterior/);
  });

  it('«Ver certificado» abre el certificado de la fila', () => {
    const alVer = vi.fn();
    render(<Historico estado={estadoBase()} onVerCertificado={alVer} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd2' } });
    fireEvent.click(screen.getByRole('button', { name: /Ver certificado de la donación del 18\/05\/2026 de Luis Gil/ }));
    expect(alVer).toHaveBeenCalledWith('c');
  });
});
