import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { crearEstadoVacio } from './services/storageService';

async function renderizarApp() {
  let resultado!: ReturnType<typeof render>;
  await act(async () => {
    resultado = render(<App />);
  });
  return resultado;
}

describe('App', () => {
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
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => crearEstadoVacio() }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('muestra los landmarks y un único h1', async () => {
    await renderizarApp();
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Navegación principal' })).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveAttribute('id', 'contenido-principal');
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('abre el Aviso Legal y la Política de Privacidad desde el footer', async () => {
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Aviso Legal' }));
    expect(screen.getByRole('dialog', { name: 'Aviso Legal' })).toBeInTheDocument();
    expect(screen.getByText(/Texto orientativo/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Política de Privacidad' }));
    const dialogo = screen.getByRole('dialog', { name: 'Política de Privacidad' });
    expect(dialogo).toHaveTextContent('Versión: 1.0-prototipo');
    expect(dialogo).toHaveTextContent('Ley 49/2002');
    expect(dialogo).toHaveTextContent('Modelo 182');
  });

  it('abre el certificado desde Donaciones y lo conecta a la barra de lectura', async () => {
    const estado = crearEstadoVacio();
    estado.entidad = { denominacion: 'Entidad Demo', nif: 'G00000001', domicilioFiscal: 'Calle 1', acogidaLey49: true };
    estado.donantes = [
      {
        id: 'd1', tipo: 'fisica', nombre: 'Ana Pérez', nif: '00000001R', domicilioFiscal: 'Calle 2',
        consentimiento: { aceptado: true, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
      },
    ];
    estado.donaciones = [
      { id: 'x', donanteId: 'd1', fecha: '2024-05-01', importeCentimos: 2550, medioPago: 'bizum', periodica: false, anonimizada: false },
    ];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => estado }));
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Donaciones' }));
    fireEvent.click(screen.getByRole('button', { name: /Ver certificado/ }));
    expect(screen.getByRole('heading', { level: 1, name: 'Certificado de donación' })).toHaveFocus();
    expect(screen.getByRole('article')).toHaveTextContent('CERT-2024-000001');
  });

  it('recorre el flujo alta de donante, donación y certificado sin NIF completo en el listado', async () => {
    const estado = crearEstadoVacio();
    estado.entidad = { denominacion: 'Entidad Demo', nif: 'G00000001', domicilioFiscal: 'Calle 1', acogidaLey49: true };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => estado }));
    await renderizarApp();

    fireEvent.click(screen.getByRole('button', { name: 'Donantes' }));
    fireEvent.change(screen.getByLabelText('Nombre y apellidos'), { target: { value: 'Ana Pérez' } });
    fireEvent.change(screen.getByLabelText('NIF/CIF'), { target: { value: '00000001R' } });
    fireEvent.change(screen.getByLabelText('Domicilio fiscal'), { target: { value: 'Calle 2' } });
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donante' }));
    expect(screen.getByRole('table', { name: 'Listado de donantes' })).not.toHaveTextContent('00000001R');

    fireEvent.click(screen.getByRole('button', { name: 'Donaciones' }));
    fireEvent.change(screen.getByLabelText('Fecha de recepción'), { target: { value: '2024-05-01' } });
    fireEvent.change(screen.getByLabelText('Importe en euros'), { target: { value: '25,50' } });
    const donante = screen.getByLabelText('Donante') as HTMLSelectElement;
    fireEvent.change(donante, { target: { value: donante.options[1].value } });
    fireEvent.click(screen.getByRole('button', { name: 'Registrar donación' }));
    expect(screen.getByRole('table', { name: 'Listado de donaciones' })).not.toHaveTextContent('00000001R');

    fireEvent.click(screen.getByRole('button', { name: /Ver certificado/ }));
    const certificado = screen.getByRole('article');
    expect(certificado).toHaveTextContent('CERT-2024-000001');
    expect(certificado).toHaveTextContent('Ana Pérez');
    expect(certificado).toHaveTextContent('25,50');
  });

  it('navega a Histórico y abre un certificado desde una fila', async () => {
    const estado = crearEstadoVacio();
    estado.entidad = { denominacion: 'Entidad Demo', nif: 'G00000001', domicilioFiscal: 'Calle 1', acogidaLey49: true };
    estado.donantes = [
      {
        id: 'd1', tipo: 'fisica', nombre: 'Ana Pérez', nif: '00000001R', domicilioFiscal: 'Calle 2',
        consentimiento: { aceptado: true, fechaHora: '2024-01-01T10:00:00.000Z', versionPolitica: '1.0-prototipo' },
      },
    ];
    estado.donaciones = [
      { id: 'x', donanteId: 'd1', fecha: '2024-05-01', importeCentimos: 2550, medioPago: 'bizum', periodica: false, anonimizada: false },
    ];
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => estado }));
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Histórico' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Histórico' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: /Ver certificado/ }));
    expect(screen.getByRole('article')).toHaveTextContent('CERT-2024-000001');
  });

  it('navega a Certificado anual desde el menú', async () => {
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Certificado anual' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Certificado anual' })).toHaveFocus();
    expect(screen.getByLabelText('Donante')).toBeInTheDocument();
  });

  it('navega a Modelo 182 desde el menú', async () => {
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Modelo 182' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Modelo 182' })).toHaveFocus();
    expect(screen.getByText(/Formato de apoyo, no oficial/)).toBeInTheDocument();
  });

  it('navega a Simulador IRPF desde el menú', async () => {
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Simulador IRPF' }));
    expect(screen.getByRole('heading', { level: 1, name: 'Simulador IRPF' })).toHaveFocus();
    expect(screen.getByText(/Simulación sin validez fiscal/)).toBeInTheDocument();
  });

  it('actualiza el título y mueve el foco al h1 al cambiar de vista', async () => {
    await renderizarApp();
    expect(document.title).toBe('Inicio · Patitas en Casa');
    fireEvent.click(screen.getByRole('button', { name: 'Donantes' }));
    const h1 = screen.getByRole('heading', { level: 1, name: 'Donantes' });
    expect(h1).toHaveFocus();
    expect(document.title).toBe('Donantes · Patitas en Casa');
  });
});
