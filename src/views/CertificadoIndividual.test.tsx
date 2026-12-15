import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import CertificadoIndividual from './CertificadoIndividual';
import { CLAVE_ESTADO, crearEstadoVacio } from '../services/storageService';
import { CLAUSULA_ACOGIMIENTO, CLAUSULA_IRREVOCABILIDAD } from '../legal/clausulas';
import type { EstadoApp } from '../models';

function estadoBase(): EstadoApp {
  const estado = crearEstadoVacio();
  estado.entidad = {
    denominacion: 'Asociación Protectora Patitas en Casa',
    nif: 'G00000001',
    domicilioFiscal: 'Calle Ficticia 12, 28000 Madrid',
    acogidaLey49: true,
  };
  estado.donantes = [
    {
      id: 'd1',
      tipo: 'fisica',
      nombre: 'Elena Gómez',
      nif: '00000001R',
      domicilioFiscal: 'Calle Ejemplo 1, 28001 Madrid',
      consentimiento: { aceptado: true, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
    },
  ];
  estado.donaciones = [
    { id: 'x', donanteId: 'd1', fecha: '2026-03-13', importeCentimos: 40000, medioPago: 'tarjeta', periodica: false, anonimizada: false },
  ];
  return estado;
}

function props(estado: EstadoApp) {
  return {
    estado,
    donacionId: 'x',
    onEstadoCambiado: vi.fn(),
    onTextoCertificado: vi.fn(),
    onVolver: vi.fn(),
  };
}

describe('CertificadoIndividual', () => {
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

  it('incluye un pie con código y fecha de expedición oculto a lectores de pantalla (R-F2-02.6)', () => {
    render(<CertificadoIndividual {...props(estadoBase())} />);
    const pie = screen.getByRole('article').querySelector('footer.certificado-pie');
    expect(pie).not.toBeNull();
    expect(pie).toHaveAttribute('aria-hidden', 'true');
    expect(pie?.textContent).toMatch(/CERT-2026-000001 · Expedido el /);
  });

  it('muestra todos los datos del art. 24 en un article', () => {
    render(<CertificadoIndividual {...props(estadoBase())} />);
    const art = screen.getByRole('article');
    expect(art).toHaveClass('certificado');
    expect(art).toHaveTextContent('Asociación Protectora Patitas en Casa');
    expect(art).toHaveTextContent('G00000001');
    expect(art).toHaveTextContent('Elena Gómez');
    expect(art).toHaveTextContent('00000001R');
    expect(art).toHaveTextContent('cuatrocientos euros');
    expect(art).toHaveTextContent('Tarjeta');
    expect(art).toHaveTextContent(CLAUSULA_ACOGIMIENTO);
    expect(art).toHaveTextContent(CLAUSULA_IRREVOCABILIDAD);
    expect(art).toHaveTextContent(/CERT-2026-000001/);
    expect(art).toHaveTextContent('13 de marzo de 2026');
  });

  it('guarda el estado con el certificado emitido y comunica el texto de lectura', () => {
    const p = props(estadoBase());
    render(<CertificadoIndividual {...p} />);
    const nuevo: EstadoApp = p.onEstadoCambiado.mock.calls[0][0];
    expect(nuevo.certificados).toHaveLength(1);
    const guardado = JSON.parse(window.localStorage.getItem(CLAVE_ESTADO)!) as EstadoApp;
    expect(guardado.certificados[0].codigo).toBe('CERT-2026-000001');
    expect(p.onTextoCertificado).toHaveBeenCalledWith(expect.stringContaining('Certificado de donación'));
  });

  it('no vuelve a guardar si el certificado ya estaba emitido', () => {
    const p = props(estadoBase());
    const { unmount } = render(<CertificadoIndividual {...p} />);
    const emitido: EstadoApp = p.onEstadoCambiado.mock.calls[0][0];
    unmount();
    const p2 = props(emitido);
    render(<CertificadoIndividual {...p2} />);
    expect(p2.onEstadoCambiado).not.toHaveBeenCalled();
    expect(screen.getByRole('article')).toHaveTextContent('CERT-2026-000001');
  });

  it('llama a window.print al pulsar Imprimir', () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<CertificadoIndividual {...props(estadoBase())} />);
    fireEvent.click(screen.getByRole('button', { name: 'Imprimir' }));
    expect(imprimir).toHaveBeenCalledTimes(1);
    imprimir.mockRestore();
  });

  it('muestra el motivo si la entidad no está acogida', () => {
    const estado = estadoBase();
    estado.entidad.acogidaLey49 = false;
    const p = props(estado);
    render(<CertificadoIndividual {...p} />);
    expect(screen.getByRole('alert')).toHaveTextContent('no está acogida a la Ley 49/2002');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(p.onEstadoCambiado).not.toHaveBeenCalled();
    expect(p.onTextoCertificado).toHaveBeenCalledWith(null);
  });

  it('muestra el motivo si la donación está anonimizada', () => {
    const estado = estadoBase();
    estado.donaciones[0] = { ...estado.donaciones[0], donanteId: null, anonimizada: true };
    render(<CertificadoIndividual {...props(estado)} />);
    expect(screen.getByRole('alert')).toHaveTextContent('anonimizada');
  });
});
