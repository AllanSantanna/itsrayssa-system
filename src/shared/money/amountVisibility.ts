/**
 * Mostrar ou ocultar os valores em dinheiro neste aparelho, como nos
 * aplicativos de banco. A escolha fica no `localStorage` (não é dado de aluno
 * e não entra no backup). Sem escolha salva, os valores aparecem.
 */
export const AMOUNTS_STORAGE_KEY = 'itsrayssa-system:amounts';
const AMOUNTS_EVENT = 'itsrayssa-system:amountschange';

/** Vale só nesta sessão quando o aparelho não deixa gravar (modo restrito). */
let sessionChoice: string | null = null;

export function amountsHidden(): boolean {
  if (sessionChoice !== null) return sessionChoice === 'hidden';
  try {
    return localStorage.getItem(AMOUNTS_STORAGE_KEY) === 'hidden';
  } catch {
    return false;
  }
}

export function setAmountsHidden(hidden: boolean): void {
  const value = hidden ? 'hidden' : 'visible';
  try {
    localStorage.setItem(AMOUNTS_STORAGE_KEY, value);
    sessionChoice = null;
  } catch {
    sessionChoice = value;
  }
  window.dispatchEvent(new Event(AMOUNTS_EVENT));
}

export function subscribeAmounts(callback: () => void): () => void {
  window.addEventListener(AMOUNTS_EVENT, callback);
  return () => window.removeEventListener(AMOUNTS_EVENT, callback);
}
