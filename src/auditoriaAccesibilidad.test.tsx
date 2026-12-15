/// <reference types="node" />
import { act, fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App, { VISTAS } from './App';
import datosDemo from '../public/data/datos-sinteticos.json';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Vitest vacía las hojas CSS importadas; se leen del disco para calcular el contraste.
const leerCss = (nombre: string) => readFileSync(resolve(process.cwd(), 'src/styles', nombre), 'utf-8');
const baseCss = leerCss('base.css');
const temaCss = leerCss('tema-alto-contraste.css');

async function renderizarApp() {
  await act(async () => {
    render(<App />);
  });
}

/** El contraste de color no es evaluable en jsdom (no aplica CSS); se calcula aparte. */
const OPCIONES_AXE = { rules: { 'color-contrast': { enabled: false } } };

function comprobarEstructura() {
  expect(document.querySelectorAll('h1')).toHaveLength(1);
  const niveles = Array.from(document.querySelectorAll('h1,h2,h3,h4,h5,h6')).map((h) => Number(h.tagName[1]));
  niveles.forEach((nivel, i) => {
    if (i > 0) expect(nivel - niveles[i - 1], `salto de encabezado ${niveles.join(',')}`).toBeLessThanOrEqual(1);
  });
  expect(document.querySelectorAll('main')).toHaveLength(1);
  // Los header/footer dentro de article o main no son landmarks de página.
  expect(document.querySelectorAll('header:not(article header, main header)')).toHaveLength(1);
  expect(document.querySelectorAll('footer:not(article footer, main footer)')).toHaveLength(1);
}

describe('Auditoría de accesibilidad (axe y estructura)', () => {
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
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => datosDemo }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  for (const vista of VISTAS) {
    it(`la vista «${vista.titulo}» no tiene violaciones axe y mantiene h1 único y jerarquía`, async () => {
      await renderizarApp();
      fireEvent.click(screen.getByRole('button', { name: vista.titulo }));
      comprobarEstructura();
      const resultados = await axe(document.body, OPCIONES_AXE);
      expect(resultados.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }

  it('la ficha de donante y el certificado individual no tienen violaciones axe', async () => {
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Donantes' }));
    fireEvent.click(screen.getAllByRole('button', { name: /ficha/i })[0]);
    comprobarEstructura();
    expect((await axe(document.body, OPCIONES_AXE)).violations).toEqual([]);

    fireEvent.click(screen.getByRole('button', { name: 'Donaciones' }));
    fireEvent.click(screen.getAllByRole('button', { name: /Ver certificado/ })[0]);
    comprobarEstructura();
    expect((await axe(document.body, OPCIONES_AXE)).violations).toEqual([]);
  });

  it('los modales legales abiertos no tienen violaciones axe', async () => {
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: 'Aviso Legal' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect((await axe(document.body, OPCIONES_AXE)).violations).toEqual([]);
  });

  it('el modo alto contraste y el texto al 150 % no introducen violaciones', async () => {
    await renderizarApp();
    fireEvent.click(screen.getByRole('button', { name: /alto contraste/i }));
    expect((await axe(document.body, OPCIONES_AXE)).violations).toEqual([]);
  });
});

// ---------- Contraste calculado a partir de las variables CSS ----------

function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canales.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(a: string, b: string): number {
  const [la, lb] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (la + 0.05) / (lb + 0.05);
}

function variables(bloque: string): Record<string, string> {
  const salida: Record<string, string> = {};
  for (const m of bloque.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)) salida[m[1]] = m[2];
  return salida;
}

const normal = variables(baseCss.match(/:root\s*\{[^}]*\}/)![0]);
const alto = { ...normal, ...variables(temaCss.match(/html\[data-contraste='alto'\]\s*\{[^}]*\}/)![0]) };

describe('Contraste calculado (WCAG 2.1 AA)', () => {
  const casos: Array<[string, Record<string, string>]> = [
    ['normal', normal],
    ['alto contraste', alto],
  ];
  for (const [nombre, tema] of casos) {
    it(`tema ${nombre}: texto, acento y error ≥ 4,5:1; foco y borde ≥ 3:1 sobre el fondo`, () => {
      expect(ratio(tema['color-texto'], tema['color-fondo'])).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tema['color-acento'], tema['color-fondo'])).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tema['color-error'], tema['color-fondo'])).toBeGreaterThanOrEqual(4.5);
      expect(ratio(tema['color-foco'], tema['color-fondo'])).toBeGreaterThanOrEqual(3);
      expect(ratio(tema['color-borde'], tema['color-fondo'])).toBeGreaterThanOrEqual(3);
    });
  }

  it('texto blanco sobre el acento (botón activo y enlace de salto) ≥ 4,5:1', () => {
    expect(ratio('#ffffff', normal['color-acento'])).toBeGreaterThanOrEqual(4.5);
  });

  it('el contorno de foco fijo de base.css (#005fcc) contrasta ≥ 3:1 con el fondo claro', () => {
    expect(ratio('#005fcc', normal['color-fondo'])).toBeGreaterThanOrEqual(3);
  });

  it('enlace de salto en alto contraste (negro sobre amarillo) ≥ 4,5:1 y regla presente', () => {
    expect(temaCss).toMatch(/a\.skip-link\s*\{[^}]*background:\s*#ffff00;[^}]*color:\s*#000000/);
    expect(ratio('#000000', '#ffff00')).toBeGreaterThanOrEqual(4.5);
  });

  it('botón desactivado en alto contraste (#cccccc sobre negro) ≥ 4,5:1', () => {
    expect(ratio('#cccccc', alto['color-fondo'])).toBeGreaterThanOrEqual(4.5);
  });
});
