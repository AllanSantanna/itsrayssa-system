/**
 * Tema claro ou escuro. A preferência fica no `localStorage` do aparelho
 * (não é dado de aluno e não entra no backup). Sem escolha salva, segue o
 * tema do sistema operacional. O script em index.html aplica o tema antes
 * da primeira pintura, sem piscar.
 */
export type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'itsrayssa-system:theme';
const THEME_EVENT = 'itsrayssa-system:themechange';

export function storedTheme(): Theme | null {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function systemTheme(): Theme {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: Theme, persist: boolean): void {
  document.documentElement.dataset.theme = theme;
  // A barra do navegador no celular acompanha a cor da superfície do tema.
  const surface = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-surface')
    .trim();
  if (surface)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', surface);
  window.dispatchEvent(new Event(THEME_EVENT));
  if (!persist) return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Sem storage (ex.: modo restrito): o tema vale só nesta sessão.
  }
}

/** Avisa quando o tema muda (os botões da barra superior e lateral se mantêm iguais). */
export function subscribeTheme(callback: () => void): () => void {
  window.addEventListener(THEME_EVENT, callback);
  return () => window.removeEventListener(THEME_EVENT, callback);
}

/**
 * Sem escolha salva, acompanha a troca de tema do sistema operacional.
 * Retorna a função que para de acompanhar.
 */
export function followSystemTheme(): () => void {
  const query = window.matchMedia?.('(prefers-color-scheme: dark)');
  if (!query) return () => {};
  const onChange = () => {
    if (storedTheme() === null) applyTheme(systemTheme(), false);
  };
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
