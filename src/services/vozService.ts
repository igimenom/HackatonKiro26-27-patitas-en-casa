export function soportado(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

/**
 * Lee el texto en voz alta en es-ES, cancelando cualquier lectura previa.
 * `alTerminar` se invoca al acabar o fallar la lectura.
 */
export function leer(texto: string, alTerminar?: () => void): boolean {
  if (!soportado()) return false;
  const sintesis = window.speechSynthesis;
  sintesis.cancel();
  const locucion = new window.SpeechSynthesisUtterance(texto);
  locucion.lang = 'es-ES';
  const voz = sintesis.getVoices?.().find((v) => v.lang.startsWith('es-ES'));
  if (voz) locucion.voice = voz;
  if (alTerminar) {
    locucion.onend = alTerminar;
    locucion.onerror = alTerminar;
  }
  sintesis.speak(locucion);
  return true;
}

export function detener(): void {
  if (soportado()) window.speechSynthesis.cancel();
}
