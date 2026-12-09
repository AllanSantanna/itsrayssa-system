import type { Release } from './releases';

export type WhatsNewDecision =
  | { action: 'none' }
  /** Instalação nova: registra a versão atual sem abrir a janela. */
  | { action: 'register'; id: string }
  | { action: 'show'; release: Release };

/**
 * Decide se a janela de novidades abre. Abre uma vez por entrada nova para
 * quem já usava o sistema (já viu uma entrada anterior ou já tem alunos).
 */
export function decideWhatsNew(
  catalog: readonly Release[],
  seen: string | null,
  hasData: boolean,
): WhatsNewDecision {
  const latest = catalog.at(-1);
  if (!latest) return { action: 'none' };
  if (seen === null && !hasData) return { action: 'register', id: latest.id };
  if (seen !== null && seen >= latest.id) return { action: 'none' };
  return { action: 'show', release: latest };
}
