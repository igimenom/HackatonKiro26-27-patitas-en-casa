import { describe, expect, it } from 'vitest';
import { crearConsentimiento } from './consentimientoService';

describe('consentimientoService', () => {
  it('lanza error si la casilla no está marcada', () => {
    expect(() => crearConsentimiento('1.0-prototipo', false)).toThrow();
  });

  it('registra aceptación, versión y fecha ISO', () => {
    const antes = Date.now();
    const c = crearConsentimiento('1.0-prototipo', true);
    expect(c.aceptado).toBe(true);
    expect(c.versionPolitica).toBe('1.0-prototipo');
    expect(new Date(c.fechaHora).toISOString()).toBe(c.fechaHora);
    expect(new Date(c.fechaHora).getTime()).toBeGreaterThanOrEqual(antes);
  });
});
