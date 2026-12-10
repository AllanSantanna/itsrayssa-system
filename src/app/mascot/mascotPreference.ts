/**
 * Mostrar ou esconder o Kiwi. A escolha fica no `localStorage` do aparelho
 * (não é dado de aluno e não entra no backup); sem escolha salva, aparece.
 */
export const MASCOT_STORAGE_KEY = 'itsrayssa-system:mascot';
const MASCOT_EVENT = 'itsrayssa-system:mascotchange';

/** Vale só nesta sessão quando o aparelho não deixa gravar (modo restrito). */
let sessionChoice: boolean | null = null;

export function mascotVisible(): boolean {
  if (sessionChoice !== null) return sessionChoice;
  try {
    return localStorage.getItem(MASCOT_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setMascotVisible(visible: boolean): void {
  try {
    localStorage.setItem(MASCOT_STORAGE_KEY, visible ? 'on' : 'off');
    sessionChoice = null;
  } catch {
    sessionChoice = visible;
  }
  window.dispatchEvent(new Event(MASCOT_EVENT));
}

export function subscribeMascot(callback: () => void): () => void {
  window.addEventListener(MASCOT_EVENT, callback);
  return () => window.removeEventListener(MASCOT_EVENT, callback);
}
