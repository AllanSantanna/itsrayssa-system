import { useSyncExternalStore } from 'react';
import { ChoiceGroup } from '../components/ChoiceGroup';
import {
  PALETTES,
  applyPalette,
  currentPalette,
  subscribeTheme,
} from './theme';

/** Escolha da paleta de cores; vale para os modos claro e escuro. */
export function PaletteChoice() {
  const palette = useSyncExternalStore(subscribeTheme, currentPalette);
  return (
    <ChoiceGroup
      legend="Cores do sistema"
      name="palette"
      options={PALETTES}
      value={palette}
      onChange={(next) => applyPalette(next, true)}
    />
  );
}
