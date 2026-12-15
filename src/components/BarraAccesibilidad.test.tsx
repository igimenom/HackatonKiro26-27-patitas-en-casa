import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import BarraAccesibilidad from './BarraAccesibilidad';
import {
  CLAVE_PREFERENCIAS,
  leerPreferencias,
  siguienteEscala,
} from '../services/preferenciasService';
import * as vozService from '../services/vozService';

function instalarLocalStorage() {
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
}

describe('preferenciasService', () => {
  beforeEach(instalarLocalStorage);

  it('devuelve valores por defecto con datos ausentes o corruptos', () => {
    expect(leerPreferencias()).toEqual({ altoContraste: false, escalaTexto: 100 });
    window.localStorage.setItem(CLAVE_PREFERENCIAS, '{no es json');
    expect(leerPreferencias()).toEqual({ altoContraste: false, escalaTexto: 100 });
    window.localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify({ escalaTexto: 999 }));
    expect(leerPreferencias().escalaTexto).toBe(100);
  });

  it('cicla la escala 100 → 125 → 150 → 100', () => {
    expect(siguienteEscala(100)).toBe(125);
    expect(siguienteEscala(125)).toBe(150);
    expect(siguienteEscala(150)).toBe(100);
  });
});

describe('BarraAccesibilidad', () => {
  beforeEach(() => {
    instalarLocalStorage();
    document.documentElement.removeAttribute('data-contraste');
    document.documentElement.removeAttribute('data-escala');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('alterna alto contraste con aria-pressed, aplica el atributo y persiste', () => {
    render(<BarraAccesibilidad />);
    const boton = screen.getByRole('button', { name: 'Alto contraste' });
    expect(boton).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(boton);
    expect(boton).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement).toHaveAttribute('data-contraste', 'alto');
    expect(leerPreferencias().altoContraste).toBe(true);
    fireEvent.click(boton);
    expect(document.documentElement).not.toHaveAttribute('data-contraste');
  });

  it('cicla el texto, anuncia el nivel y lo persiste', () => {
    render(<BarraAccesibilidad />);
    fireEvent.click(screen.getByRole('button', { name: 'Texto: 100 %' }));
    expect(screen.getByRole('button', { name: 'Texto: 125 %' })).toBeInTheDocument();
    expect(document.documentElement).toHaveAttribute('data-escala', '125');
    expect(screen.getByText('Tamaño de texto 125 %')).toHaveAttribute('aria-live', 'polite');
    expect(leerPreferencias().escalaTexto).toBe(125);
  });

  it('restaura las preferencias guardadas al montar', () => {
    window.localStorage.setItem(
      CLAVE_PREFERENCIAS,
      JSON.stringify({ altoContraste: true, escalaTexto: 150 }),
    );
    render(<BarraAccesibilidad />);
    expect(document.documentElement).toHaveAttribute('data-contraste', 'alto');
    expect(document.documentElement).toHaveAttribute('data-escala', '150');
  });

  it('sin soporte de voz deshabilita la lectura y muestra el motivo', () => {
    vi.spyOn(vozService, 'soportado').mockReturnValue(false);
    render(<BarraAccesibilidad textoCertificado="Texto" />);
    expect(screen.getByRole('button', { name: 'Leer certificado en voz alta' })).toBeDisabled();
    expect(screen.getByText(/no está disponible en este navegador/)).toBeVisible();
  });

  it('con soporte pero sin certificado deshabilita la lectura y explica el motivo', () => {
    vi.spyOn(vozService, 'soportado').mockReturnValue(true);
    render(<BarraAccesibilidad />);
    expect(screen.getByRole('button', { name: 'Leer certificado en voz alta' })).toBeDisabled();
    expect(screen.getByText(/Abra un certificado/)).toBeVisible();
  });

  it('lee en es-ES y permite detener la lectura', () => {
    const speak = vi.fn();
    const cancel = vi.fn();
    vi.stubGlobal('SpeechSynthesisUtterance', function (this: { text: string }, t: string) {
      this.text = t;
    });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak, cancel, getVoices: () => [] },
    });
    render(<BarraAccesibilidad textoCertificado="Cien euros" />);
    fireEvent.click(screen.getByRole('button', { name: 'Leer certificado en voz alta' }));
    expect(speak).toHaveBeenCalledTimes(1);
    expect(speak.mock.calls[0][0]).toMatchObject({ text: 'Cien euros', lang: 'es-ES' });
    fireEvent.click(screen.getByRole('button', { name: 'Detener lectura' }));
    expect(cancel).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Leer certificado en voz alta' })).toBeInTheDocument();
    Reflect.deleteProperty(window, 'speechSynthesis');
  });
});
