import { describe, expect, it } from 'vitest';
import { AVISO_LEGAL } from './avisoLegal';
import { POLITICA_PRIVACIDAD, VERSION_POLITICA } from './politicaPrivacidad';

const texto = (d: typeof AVISO_LEGAL) => d.secciones.map((s) => `${s.titulo} ${s.texto}`).join(' ');

describe('textos legales', () => {
  it('la versión de la política es 1.0-prototipo', () => {
    expect(VERSION_POLITICA).toBe('1.0-prototipo');
  });

  it('ambos documentos llevan el aviso de carácter orientativo', () => {
    for (const d of [AVISO_LEGAL, POLITICA_PRIVACIDAD]) {
      expect(d.aviso).toContain('Texto orientativo');
      expect(d.aviso).toContain('No constituye asesoramiento jurídico');
    }
  });

  it('el aviso legal tiene 8 secciones y cita LSSI-CE y Ley 49/2002', () => {
    expect(AVISO_LEGAL.secciones).toHaveLength(8);
    expect(texto(AVISO_LEGAL)).toContain('Ley 34/2002 (LSSI-CE)');
    expect(texto(AVISO_LEGAL)).toContain('G00000001');
  });

  it('la política tiene 10 secciones con responsable, finalidad fiscal y derechos RGPD', () => {
    const t = texto(POLITICA_PRIVACIDAD);
    expect(POLITICA_PRIVACIDAD.secciones).toHaveLength(10);
    expect(t).toContain('privacidad@patitas-en-casa.example');
    expect(t).toContain('Ley 49/2002');
    expect(t).toContain('Modelo 182');
    for (const derecho of ['acceso', 'rectificación', 'supresión', 'oposición', 'limitación', 'portabilidad']) {
      expect(t.toLowerCase()).toContain(derecho);
    }
    expect(t).toContain('www.aepd.es');
  });
});
