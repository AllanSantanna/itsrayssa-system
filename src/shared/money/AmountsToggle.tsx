import { useSyncExternalStore } from 'react';
import { Icon } from '../components/Icon';
import {
  amountsHidden,
  setAmountsHidden,
  subscribeAmounts,
} from './amountVisibility';

/** Botão de olho que oculta ou mostra os valores e lembra a escolha. */
export function AmountsToggle() {
  const hidden = useSyncExternalStore(subscribeAmounts, amountsHidden);
  const label = hidden ? 'Mostrar valores' : 'Ocultar valores';
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      title={label}
      onClick={() => setAmountsHidden(!hidden)}
    >
      <Icon name={hidden ? 'eyeOff' : 'eye'} />
    </button>
  );
}
