import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ExportadorModelo182 from './ExportadorModelo182';
import { crearEstadoVacio } from '../services/storageService';
import type { Donacion, EstadoApp } from '../models';

const consentimiento = { aceptado: true as const, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' };

function don(id: string, donanteId: string, fecha: string, euros: number): Donacion {
  return { id, donanteId, fecha, importeCentimos: euros * 100, medioPago: 'transferencia', periodica: false, anonimizada: false };
}

function estadoBase(): EstadoApp {
  const estado = crearEstadoVacio();
  estado.entidad.nif = 'G00000001';
  estado.donantes = [
    { id: 'elena', tipo: 'fisica', nombre: 'Elena Gómez', nif: '00000001R', domicilioFiscal: 'C 1', consentimiento },
    { id: 'sl', tipo: 'juridica', nombre: 'Empresa SL', nif: 'B00000003', domicilioFiscal: 'C 3', consentimiento },
  ];
  estado.donaciones = [
    don('e1', 'elena', '2026-03-01', 400),
    don('s1', 'sl', '2026-03-01', 1000),
    don('s2', 'sl', '2025-03-01', 100),
  ];
  return estado;
}

afterEach(() => vi.restoreAllMocks());

describe('ExportadorModelo182', () => {
  it('muestra el aviso permanente de formato no oficial', () => {
    render(<ExportadorModelo182 estado={estadoBase()} />);
    expect(screen.getByRole('note')).toHaveTextContent(/No es el fichero oficial de la AEAT/);
    expect(screen.getByRole('note')).toHaveTextContent('longitud fija');
  });

  it('vista previa del último ejercicio con totales y NIF enmascarado', () => {
    render(<ExportadorModelo182 estado={estadoBase()} />);
    expect(screen.getByRole('status')).toHaveTextContent(/2 registros/);
    expect(screen.getByRole('status')).toHaveTextContent(/1\.?400,00\s€/);
    expect(screen.getByText('Elena Gómez')).toBeInTheDocument();
    expect(screen.queryByText('00000001R')).not.toBeInTheDocument();
    expect(screen.queryByText('B00000003')).not.toBeInTheDocument();
  });

  it('cambiar de ejercicio actualiza la vista previa y el nombre del fichero', () => {
    render(<ExportadorModelo182 estado={estadoBase()} />);
    fireEvent.change(screen.getByLabelText('Ejercicio'), { target: { value: '2025' } });
    expect(screen.getByRole('status')).toHaveTextContent(/1 registro\b/);
    expect(screen.getByRole('button', { name: 'Descargar modelo182-2025.csv' })).toBeEnabled();
  });

  it('sin registros muestra mensaje y desactiva la descarga', () => {
    render(<ExportadorModelo182 estado={estadoBase()} />);
    fireEvent.change(screen.getByLabelText('Ejercicio'), { target: { value: '2024' } });
    expect(screen.getByRole('status')).toHaveTextContent('No hay registros para el ejercicio 2024.');
    expect(screen.getByRole('button', { name: /Descargar/ })).toBeDisabled();
  });

  it('la descarga usa Blob con NIF completo, nombre modelo182-AAAA.csv y libera la URL', async () => {
    const crear = vi.fn(() => 'blob:prueba');
    const revocar = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { value: crear, configurable: true, writable: true });
    Object.defineProperty(URL, 'revokeObjectURL', { value: revocar, configurable: true, writable: true });
    const clic = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(<ExportadorModelo182 estado={estadoBase()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Descargar modelo182-2026.csv' }));

    expect(crear).toHaveBeenCalledTimes(1);
    const blob = (crear.mock.calls[0] as unknown as [Blob])[0];
    expect(blob).toBeInstanceOf(Blob);
    const texto = await new Promise<string>((resolve) => {
      const lector = new FileReader();
      lector.onload = () => resolve(String(lector.result));
      lector.readAsText(blob);
    });
    expect(texto).toContain('00000001R');
    expect(texto).toContain('B00000003');
    expect(clic).toHaveBeenCalledTimes(1);
    expect(revocar).toHaveBeenCalledWith('blob:prueba');
  });
});
