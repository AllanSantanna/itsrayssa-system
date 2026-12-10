/**
 * Preferências do Kiwi neste aparelho: mostrar ou esconder e como se mexe.
 * Ficam no `localStorage` (não são dado de aluno e não entram no backup).
 * Sem escolha salva, ele aparece e segue o aparelho quanto ao movimento.
 */
export const MASCOT_STORAGE_KEY = 'itsrayssa-system:mascot';
export const MASCOT_MOTION_STORAGE_KEY = 'itsrayssa-system:mascot-motion';
const MASCOT_EVENT = 'itsrayssa-system:mascotchange';

/**
 * `device`: fica parado quando o aparelho pede menos movimento.
 * `always`: anima mesmo assim, por escolha explícita da pessoa.
 */
export const MASCOT_MOTIONS = [
  { value: 'device', label: 'Seguir o aparelho' },
  { value: 'always', label: 'Sempre animado' },
] as const;
export type MascotMotion = (typeof MASCOT_MOTIONS)[number]['value'];

/** Valem só nesta sessão quando o aparelho não deixa gravar (modo restrito). */
const sessionChoices = new Map<string, string>();

function read(key: string): string | null {
  const session = sessionChoices.get(key);
  if (session !== undefined) return session;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
    sessionChoices.delete(key);
  } catch {
    sessionChoices.set(key, value);
  }
  window.dispatchEvent(new Event(MASCOT_EVENT));
}

export function mascotVisible(): boolean {
  return read(MASCOT_STORAGE_KEY) !== 'off';
}

export function setMascotVisible(visible: boolean): void {
  write(MASCOT_STORAGE_KEY, visible ? 'on' : 'off');
}

export function mascotMotion(): MascotMotion {
  return read(MASCOT_MOTION_STORAGE_KEY) === 'always' ? 'always' : 'device';
}

export function setMascotMotion(motion: MascotMotion): void {
  write(MASCOT_MOTION_STORAGE_KEY, motion);
}

export function subscribeMascot(callback: () => void): () => void {
  window.addEventListener(MASCOT_EVENT, callback);
  return () => window.removeEventListener(MASCOT_EVENT, callback);
}
