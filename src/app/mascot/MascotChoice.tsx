import { useSyncExternalStore } from 'react';
import { Checkbox } from '../../shared/components/Checkbox';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import {
  MASCOT_MOTIONS,
  mascotMotion,
  mascotVisible,
  setMascotMotion,
  setMascotVisible,
  subscribeMascot,
} from './mascotPreference';

/** Liga ou desliga o Kiwi neste aparelho e escolhe como ele se mexe. */
export function MascotChoice() {
  const visible = useSyncExternalStore(subscribeMascot, mascotVisible);
  const motion = useSyncExternalStore(subscribeMascot, mascotMotion);
  return (
    <>
      <Checkbox
        label="Mostrar o Kiwi"
        description="O mascote mostra os avisos, como notas fiscais a emitir."
        checked={visible}
        onChange={setMascotVisible}
      />
      {visible && (
        <>
          <ChoiceGroup
            legend="Movimento do Kiwi"
            name="mascot-motion"
            options={MASCOT_MOTIONS}
            value={motion}
            onChange={setMascotMotion}
          />
          <p className="text-muted">
            Em “Seguir o aparelho”, o Kiwi fica parado quando o aparelho está
            configurado para reduzir animações.
          </p>
        </>
      )}
    </>
  );
}
