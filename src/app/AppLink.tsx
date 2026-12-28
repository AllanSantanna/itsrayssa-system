import type { ComponentPropsWithoutRef, MouseEvent } from 'react';
import { useNavigation } from './navigationContext';
import { hrefOf, type Route } from './routes';

type Props = Omit<ComponentPropsWithoutRef<'a'>, 'href'> & { to: Route };

/**
 * Link interno: é um `<a href>` real (abre em nova aba com Ctrl/Cmd ou botão
 * do meio); o clique simples navega sem recarregar a página.
 */
export function AppLink({ to, onClick, ...props }: Props) {
  const { navigate } = useNavigation();
  function follow(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    event.preventDefault();
    navigate(to);
  }
  return <a {...props} href={hrefOf(to)} onClick={follow} />;
}
