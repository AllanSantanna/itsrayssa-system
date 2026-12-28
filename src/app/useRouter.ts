import { useCallback, useEffect, useRef, useState } from 'react';
import { PAGE_TITLE_ID } from '../shared/components/PageHeader';
import type { NavigateOptions } from './navigationContext';
import { hrefOf, routeFromPath, type Route } from './routes';

function currentRoute(): Route {
  return routeFromPath(window.location.pathname) ?? { name: 'home' };
}

/**
 * Navegação pela History API: cada tela tem URL própria, aceita acesso
 * direto, recarga e Voltar/Avançar. Depois de navegar, o foco vai para o
 * título da nova tela (leitores de tela anunciam a mudança) e a página volta
 * ao topo. Uma mensagem de confirmação (`flash`) vale só para a próxima tela.
 */
export function useRouter() {
  const [route, setRoute] = useState<Route>(currentRoute);
  const [flash, setFlash] = useState<string | null>(null);
  const moved = useRef(false);

  useEffect(() => {
    // Caminho desconhecido: corrige a URL sem criar entrada no histórico.
    if (routeFromPath(window.location.pathname) === null)
      window.history.replaceState(null, '', hrefOf({ name: 'home' }));
    function onPopState() {
      moved.current = true;
      setFlash(null);
      setRoute(currentRoute());
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    document.getElementById(PAGE_TITLE_ID)?.focus();
    window.scrollTo?.({ top: 0 });
  }, [route]);

  const navigate = useCallback((next: Route, options: NavigateOptions = {}) => {
    const href = hrefOf(next);
    if (window.location.pathname !== href) {
      if (options.replace) window.history.replaceState(null, '', href);
      else window.history.pushState(null, '', href);
    }
    moved.current = true;
    setFlash(options.flash ?? null);
    setRoute(next);
  }, []);

  return { route, navigate, flash, dismissFlash: () => setFlash(null) };
}
