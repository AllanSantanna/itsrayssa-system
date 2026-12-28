import { useSyncExternalStore } from 'react';
import { amountsHidden, subscribeAmounts } from './amountVisibility';
import { formatCents, formatCentsCompact } from './money';

/** Tamanho fixo: não deixa adivinhar a grandeza do valor. */
export const HIDDEN_AMOUNT = 'R$ ••••';
const hide = () => HIDDEN_AMOUNT;

/**
 * Formatação de dinheiro para exibir na tela: respeita o botão de ocultar
 * valores (`AmountsToggle`). Campos de digitação continuam com `formatCents`.
 */
export function useAmounts(): {
  hidden: boolean;
  formatCents: (cents: number) => string;
  formatCentsCompact: (cents: number) => string;
} {
  const hidden = useSyncExternalStore(subscribeAmounts, amountsHidden);
  return hidden
    ? { hidden, formatCents: hide, formatCentsCompact: hide }
    : { hidden, formatCents, formatCentsCompact };
}
