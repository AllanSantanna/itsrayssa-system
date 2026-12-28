import { createContext, useContext } from 'react';
import type { Route } from './routes';

export interface NavigateOptions {
  /** Substitui a entrada atual do histórico (ex.: depois de salvar). */
  replace?: boolean;
  /** Mensagem de confirmação mostrada no topo da próxima tela. */
  flash?: string;
}

export interface Navigation {
  route: Route;
  navigate: (route: Route, options?: NavigateOptions) => void;
}

export const NavigationContext = createContext<Navigation | null>(null);

/** Tela atual e função de navegar. Só funciona dentro do `App`. */
export function useNavigation(): Navigation {
  const navigation = useContext(NavigationContext);
  if (!navigation) throw new Error('useNavigation fora do NavigationContext.');
  return navigation;
}
