/**
 * Aparência em dois eixos independentes: modo (claro ou escuro) e paleta
 * (Padrão ou Rayssa). As escolhas ficam no `localStorage` do aparelho (não são
 * dado de aluno e não entram no backup). Sem modo salvo, segue o tema do
 * sistema operacional; sem paleta salva, usa a Padrão. O script em index.html
 * aplica os dois antes da primeira pintura, sem piscar.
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

/** Grava a preferência; sem storage (ex.: modo restrito), vale só nesta sessão. */
function persistChoice(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Sem storage: a escolha vale só nesta sessão.
  }
}

/** Atualiza a barra do navegador e avisa os controles de aparência. */
function announceAppearance(): void {
  // A barra do navegador no celular acompanha a cor da superfície do tema.
  const surface = getComputedStyle(document.documentElement)
    .getPropertyValue('--color-surface')
    .trim();
  if (surface)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', surface);
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function applyTheme(theme: Theme, persist: boolean): void {
  document.documentElement.dataset.theme = theme;
  announceAppearance();
  if (persist) persistChoice(THEME_STORAGE_KEY, theme);
}

/** Paletas de cores, na ordem em que aparecem nas Configurações. */
export const PALETTES = [
  { value: 'default', label: 'Padrão' },
  { value: 'rayssa', label: 'Rayssa' },
] as const;
export type Palette = (typeof PALETTES)[number]['value'];
export const PALETTE_STORAGE_KEY = 'itsrayssa-system:palette';

function isPalette(value: unknown): value is Palette {
  return PALETTES.some((palette) => palette.value === value);
}

export function currentPalette(): Palette {
  const value = document.documentElement.dataset.palette;
  return isPalette(value) ? value : 'default';
}

/** A Padrão não usa atributo: os tokens de `:root` já são os dela. */
export function applyPalette(palette: Palette, persist: boolean): void {
  if (palette === 'default') delete document.documentElement.dataset.palette;
  else document.documentElement.dataset.palette = palette;
  announceAppearance();
  if (persist) persistChoice(PALETTE_STORAGE_KEY, palette);
}

/** Avisa quando o modo ou a paleta mudam (todos os controles se mantêm iguais). */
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
