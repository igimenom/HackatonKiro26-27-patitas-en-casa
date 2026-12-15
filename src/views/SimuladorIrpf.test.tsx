import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import SimuladorIrpf from './SimuladorIrpf';
import { crearEstadoVacio } from '../services/storageService';
import type { Donacion, EstadoApp } from '../models';

const consentimiento = { aceptado: true as const, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' };

function don(id: string, donanteId: string, fecha: string, euros: number): Donacion {
  return { id, donanteId, fecha, importeCentimos: euros * 100, medioPago: 'transferencia', periodica: false, anonimizada: false };
}

function estadoBase(): EstadoApp {
  const estado = crearEstadoVacio();
  estado.donantes = [
    { id: 'elena', tipo: 'fisica', nombre: 'Elena Gómez', nif: '00000001R', domicilioFiscal: 'C 1', consentimiento },
    { id: 'carlos', tipo: 'fisica', nombre: 'Carlos Ruiz', nif: '00000002W', domicilioFiscal: 'C 2', consentimiento },
    { id: 'sl', tipo: 'juridica', nombre: 'Empresa SL', nif: 'B00000003', domicilioFiscal: 'C 3', consentimiento },
  ];
  estado.donaciones = [
    don('e1', 'elena', '2024-03-01', 100),
    don('e2', 'elena', '2025-03-01', 200),
    don('e3', 'elena', '2026-03-01', 400),
    don('c1', 'carlos', '2024-03-01', 500),
    don('c2', 'carlos', '2025-03-01', 200),
    don('c3', 'carlos', '2026-03-01', 400),
    don('s1', 'sl', '2026-03-01', 1000),
  ];
  return estado;
}

const resultado = () => screen.getByRole('status');

function simular(donante: string, ejercicio: string) {
  fireEvent.change(screen.getByLabelText('Donante'), { target: { value: donante } });
  fireEvent.change(screen.getByLabelText('Ejercicio'), { target: { value: ejercicio } });
}

describe('SimuladorIrpf', () => {
  it('muestra el aviso «Simulación sin validez fiscal» y el resultado en aria-live polite', () => {
    render(<SimuladorIrpf estado={estadoBase()} />);
    expect(screen.getByText(/Simulación sin validez fiscal/)).toBeInTheDocument();
    expect(resultado()).toHaveAttribute('aria-live', 'polite');
    expect(resultado()).toHaveTextContent('Seleccione un donante y un ejercicio');
  });

  it('Elena 2026 → 267,50 € con recurrencia al 45 %', () => {
    render(<SimuladorIrpf estado={estadoBase()} />);
    simular('elena', '2026');
    expect(resultado()).toHaveTextContent(/267,50\s€/);
    expect(resultado()).toHaveTextContent('45 %');
    expect(resultado()).toHaveTextContent('por donación recurrente');
  });

  it('Carlos 2026 → 260,00 € sin recurrencia y explica el motivo', () => {
    render(<SimuladorIrpf estado={estadoBase()} />);
    simular('carlos', '2026');
    expect(resultado()).toHaveTextContent(/260,00\s€/);
    expect(resultado()).toHaveTextContent('40 %');
    expect(resultado()).toHaveTextContent(/importe\(2024\) ≤ importe\(2025\) ≤ importe\(2026\)/);
  });

  it('persona jurídica: informa y no calcula', () => {
    render(<SimuladorIrpf estado={estadoBase()} />);
    simular('sl', '2026');
    expect(resultado()).toHaveTextContent('personas físicas');
    expect(resultado()).not.toHaveTextContent('Deducción total');
  });

  it('importe libre sin donante: 40 % sin recurrencia, actualiza en tiempo real', () => {
    render(<SimuladorIrpf estado={estadoBase()} />);
    fireEvent.click(screen.getByLabelText('Importe libre'));
    fireEvent.change(screen.getByLabelText('Importe en euros'), { target: { value: '400' } });
    expect(resultado()).toHaveTextContent(/260,00\s€/);
    expect(resultado()).toHaveTextContent('Sin donante y ejercicio');
    fireEvent.change(screen.getByLabelText('Importe en euros'), { target: { value: '200' } });
    expect(resultado()).toHaveTextContent(/160,00\s€/);
    expect(resultado()).toHaveTextContent('No se evalúa');
  });

  it('importe libre con donante y ejercicio calcula la recurrencia con el histórico', () => {
    render(<SimuladorIrpf estado={estadoBase()} />);
    fireEvent.click(screen.getByLabelText('Importe libre'));
    fireEvent.change(screen.getByLabelText(/Donante/), { target: { value: 'elena' } });
    fireEvent.change(screen.getByLabelText('Ejercicio'), { target: { value: '2026' } });
    fireEvent.change(screen.getByLabelText('Importe en euros'), { target: { value: '400' } });
    expect(resultado()).toHaveTextContent(/267,50\s€/);
  });

  it('importe libre inválido muestra error accesible', () => {
    render(<SimuladorIrpf estado={estadoBase()} />);
    fireEvent.click(screen.getByLabelText('Importe libre'));
    fireEvent.change(screen.getByLabelText('Importe en euros'), { target: { value: 'abc' } });
    expect(screen.getByRole('alert')).toHaveTextContent(/mayor que 0/);
    expect(screen.getByLabelText('Importe en euros')).toHaveAttribute('aria-invalid', 'true');
  });
});
