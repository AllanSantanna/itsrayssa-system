import type { Tone } from '../../shared/components/tone';
import { formatDate } from '../../shared/dates/civilDate';
import type { ContractState } from './model';

/** Selo da situação do contrato. */
export function contractBadge(state: ContractState): {
  tone: Tone;
  label: string;
} {
  switch (state.kind) {
    case 'none':
      return { tone: 'neutral', label: 'Sem contrato' };
    case 'upcoming':
      return { tone: 'primary', label: 'Contrato ainda não começou' };
    case 'active':
      return {
        tone: 'neutral',
        label: `Contrato até ${formatDate(state.end)}`,
      };
    case 'ending':
      return {
        tone: 'warning',
        label:
          state.daysLeft === 0
            ? 'Contrato termina hoje'
            : `Contrato termina em ${state.daysLeft} ${state.daysLeft === 1 ? 'dia' : 'dias'}`,
      };
    case 'ended':
      return { tone: 'error', label: 'Contrato encerrado' };
  }
}

/** `3` → `3 meses`; `1` → `1 mês`. */
export function monthsLabel(months: number): string {
  return `${months} ${months === 1 ? 'mês' : 'meses'}`;
}
