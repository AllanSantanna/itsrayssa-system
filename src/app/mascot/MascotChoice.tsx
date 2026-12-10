import { useSyncExternalStore } from 'react';
import { Checkbox } from '../../shared/components/Checkbox';
import {
  mascotVisible,
  setMascotVisible,
  subscribeMascot,
} from './mascotPreference';

/** Liga ou desliga o Kiwi neste aparelho. */
export function MascotChoice() {
  const visible = useSyncExternalStore(subscribeMascot, mascotVisible);
  return (
    <Checkbox
      label="Mostrar o Kiwi"
      description="O mascote mostra os avisos, como notas fiscais a emitir."
      checked={visible}
      onChange={setMascotVisible}
    />
  );
}
