export const CLAVE_PREFERENCIAS = 'patitas.preferencias';

export type EscalaTexto = 100 | 125 | 150;

export interface Preferencias {
  altoContraste: boolean;
  escalaTexto: EscalaTexto;
}

export const PREFERENCIAS_POR_DEFECTO: Preferencias = { altoContraste: false, escalaTexto: 100 };

const ESCALAS: readonly EscalaTexto[] = [100, 125, 150];

/** Lee las preferencias guardadas; ante datos ausentes o corruptos devuelve las de por defecto. */
export function leerPreferencias(): Preferencias {
  try {
    const crudo = window.localStorage.getItem(CLAVE_PREFERENCIAS);
    if (!crudo) return { ...PREFERENCIAS_POR_DEFECTO };
    const dato = JSON.parse(crudo) as Partial<Preferencias> | null;
    const escala = ESCALAS.find((e) => e === dato?.escalaTexto) ?? 100;
    return { altoContraste: dato?.altoContraste === true, escalaTexto: escala };
  } catch {
    return { ...PREFERENCIAS_POR_DEFECTO };
  }
}

export function guardarPreferencias(preferencias: Preferencias): void {
  try {
    window.localStorage.setItem(CLAVE_PREFERENCIAS, JSON.stringify(preferencias));
  } catch {
    // Sin almacenamiento disponible: las preferencias solo duran la sesión.
  }
}

/** Refleja las preferencias en atributos de <html> usados por los temas CSS. */
export function aplicarPreferencias(
  preferencias: Preferencias,
  raiz: HTMLElement = document.documentElement,
): void {
  if (preferencias.altoContraste) raiz.setAttribute('data-contraste', 'alto');
  else raiz.removeAttribute('data-contraste');
  raiz.setAttribute('data-escala', String(preferencias.escalaTexto));
}

/** Cicla 100 → 125 → 150 → 100. */
export function siguienteEscala(actual: EscalaTexto): EscalaTexto {
  return ESCALAS[(ESCALAS.indexOf(actual) + 1) % ESCALAS.length];
}
