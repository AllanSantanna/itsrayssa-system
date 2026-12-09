import { useSyncExternalStore } from 'react';
import { Icon } from '../components/Icon';
import { applyTheme, currentTheme, subscribeTheme, type Theme } from './theme';

/** Botão que alterna entre tema claro e escuro e lembra a escolha. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeTheme, currentTheme);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  const label = next === 'dark' ? 'Usar tema escuro' : 'Usar tema claro';
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      title={label}
      onClick={() => applyTheme(next, true)}
    >
      <Icon name={next === 'dark' ? 'moon' : 'sun'} />
    </button>
  );
}
