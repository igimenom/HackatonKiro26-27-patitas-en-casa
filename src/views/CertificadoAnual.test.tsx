import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CertificadoAnual from './CertificadoAnual';
import { CLAVE_ESTADO, crearEstadoVacio } from '../services/storageService';
import { CLAUSULA_ACOGIMIENTO, CLAUSULA_IRREVOCABILIDAD } from '../legal/clausulas';
import type { Donacion, EstadoApp } from '../models';

function don(id: string, fecha: string, importeCentimos: number, extra: Partial<Donacion> = {}): Donacion {
  return { id, donanteId: 'd1', fecha, importeCentimos, medioPago: 'transferencia', periodica: false, anonimizada: false, ...extra };
}

function estadoBase(): EstadoApp {
  const estado = crearEstadoVacio();
  estado.entidad = {
    denominacion: 'Asociación Protectora Patitas en Casa',
    nif: 'G00000001',
    domicilioFiscal: 'Calle Ficticia 12, 28000 Madrid',
    acogidaLey49: true,
  };
  const consentimiento = { aceptado: true as const, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' };
  estado.donantes = [
    { id: 'd1', tipo: 'fisica', nombre: 'Elena Gómez', nif: '00000001R', domicilioFiscal: 'Calle Ejemplo 1', consentimiento },
    { id: 'd2', tipo: 'fisica', nombre: 'Carlos Ruiz', nif: '00000002W', domicilioFiscal: 'Avenida Demo 2', consentimiento },
  ];
  estado.donaciones = [
    don('a', '2025-03-14', 30000),
    don('b', '2026-01-10', 25000, { periodica: true, periodicidad: 'mensual' }),
    don('c', '2026-03-13', 15000, { medioPago: 'tarjeta' }),
  ];
  return estado;
}

function props(estado: EstadoApp) {
  return { estado, onEstadoCambiado: vi.fn(), onTextoCertificado: vi.fn() };
}

describe('CertificadoAnual', () => {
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

  it('no muestra certificado hasta elegir donante', () => {
    render(<CertificadoAnual {...props(estadoBase())} />);
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.getByText(/Seleccione un donante para ver/)).toBeInTheDocument();
  });

  it('deriva los ejercicios de las donaciones y muestra tabla, marca periódica y total en cifras y letra', () => {
    render(<CertificadoAnual {...props(estadoBase())} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd1' } });

    const ejercicio = screen.getByLabelText('Ejercicio') as HTMLSelectElement;
    expect([...ejercicio.options].map((o) => o.value)).toEqual(['2026', '2025']);
    expect(ejercicio.value).toBe('2026');

    const art = screen.getByRole('article');
    expect(art).toHaveClass('certificado');
    expect(art).toHaveTextContent('CERT-2026-000001');
    expect(art).toHaveTextContent('00000001R');
    expect(screen.getByRole('table', { name: 'Donaciones del ejercicio 2026' })).toBeInTheDocument();
    expect(art).toHaveTextContent('Periódica (mensual)');
    expect(art).toHaveTextContent('Puntual');
    expect(art).toHaveTextContent(/400,00\s*€/);
    expect(art).toHaveTextContent('cuatrocientos euros');
    expect(art).toHaveTextContent(CLAUSULA_ACOGIMIENTO);
    expect(art).toHaveTextContent(CLAUSULA_IRREVOCABILIDAD);
  });

  it('cambia de ejercicio y reutiliza el código al volver a verlo', () => {
    const p = props(estadoBase());
    render(<CertificadoAnual {...p} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd1' } });
    fireEvent.change(screen.getByLabelText('Ejercicio'), { target: { value: '2025' } });
    const art = screen.getByRole('article');
    expect(art).toHaveTextContent('CERT-2025-');
    expect(art).toHaveTextContent('trescientos euros');
  });

  it('informa y no genera certificado si el donante no tiene donaciones', () => {
    const p = props(estadoBase());
    render(<CertificadoAnual {...p} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd2' } });
    expect(screen.getByRole('status')).toHaveTextContent('Carlos Ruiz no tiene donaciones registradas');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Ejercicio')).toBeDisabled();
    expect(p.onEstadoCambiado).not.toHaveBeenCalled();
  });

  it('guarda el estado con guardarEstado y comunica el texto de lectura a la barra', () => {
    const p = props(estadoBase());
    render(<CertificadoAnual {...p} />);
    expect(p.onTextoCertificado).toHaveBeenLastCalledWith(null);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd1' } });
    const nuevo: EstadoApp = p.onEstadoCambiado.mock.calls[0][0];
    expect(nuevo.certificados).toHaveLength(1);
    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_ESTADO)!) as EstadoApp;
    expect(guardado.certificados[0].tipo).toBe('anual');
    const texto = p.onTextoCertificado.mock.lastCall![0] as string;
    expect(texto).toContain('Certificado anual de donaciones');
    expect(texto).toContain('Total del ejercicio 2026');
  });

  it('muestra el motivo si la entidad no está acogida a la Ley 49/2002', () => {
    const estado = estadoBase();
    estado.entidad.acogidaLey49 = false;
    render(<CertificadoAnual {...props(estado)} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd1' } });
    expect(screen.getByRole('alert')).toHaveTextContent('no está acogida a la Ley 49/2002');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('llama a window.print al pulsar Imprimir', () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<CertificadoAnual {...props(estadoBase())} />);
    fireEvent.change(screen.getByLabelText('Donante'), { target: { value: 'd1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Imprimir' }));
    expect(imprimir).toHaveBeenCalledTimes(1);
    imprimir.mockRestore();
  });
});
