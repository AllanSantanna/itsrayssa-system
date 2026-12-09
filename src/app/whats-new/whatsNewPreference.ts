/**
 * Última entrada de novidades já apresentada neste navegador. Fica no
 * `localStorage` (não é dado de aluno e não entra no backup) e nunca regride.
 */
export const WHATS_NEW_STORAGE_KEY = 'itsrayssa-system:whats-new';

export function readSeenRelease(): string | null {
  try {
    const raw = localStorage.getItem(WHATS_NEW_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'version' in parsed &&
      parsed.version === 1 &&
      'data' in parsed &&
      typeof parsed.data === 'object' &&
      parsed.data !== null &&
      'seen' in parsed.data &&
      typeof parsed.data.seen === 'string'
    )
      return parsed.data.seen;
    return null;
  } catch {
    return null;
  }
}

/** Grava a entrada vista, sem nunca voltar para uma anterior. */
export function writeSeenRelease(id: string): void {
  const current = readSeenRelease();
  if (current !== null && current >= id) return;
  try {
    localStorage.setItem(
      WHATS_NEW_STORAGE_KEY,
      JSON.stringify({ version: 1, data: { seen: id } }),
    );
  } catch {
    // Sem storage: a janela pode reaparecer, mas nada quebra.
  }
}
