import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Garante que cada combinação de paleta e modo é completa e legível: os blocos
 * de tokens.css são lidos na ordem em que o navegador os aplica e os pares de
 * texto e fundo são medidos pela fórmula de contraste da WCAG 2.2.
 */
// O Vitest roda na raiz do projeto (o jsdom não expõe import.meta.url como arquivo).
const css = readFileSync('src/shared/styles/tokens.css', 'utf8').replace(
  /\/\*[\s\S]*?\*\//g,
  '',
);

const blocks = new Map<string, Map<string, string>>();
for (const [, selector = '', body = ''] of css.matchAll(
  /([^{}]+)\{([^{}]*)\}/g,
))
  blocks.set(
    selector.trim(),
    new Map(
      [...body.matchAll(/(--color-[\w-]+)\s*:\s*([^;]+);/g)].map(
        ([, name = '', value = '']) => [name, value.trim()],
      ),
    ),
  );

const ROOT = ':root';
const DARK = ":root[data-theme='dark']";
const RAYSSA = ":root[data-palette='rayssa']";
const RAYSSA_DARK = ":root[data-palette='rayssa'][data-theme='dark']";

const COMBINATIONS = {
  'Padrão claro': [ROOT],
  'Padrão escuro': [ROOT, DARK],
  'Rayssa claro': [ROOT, RAYSSA],
  'Rayssa escuro': [ROOT, DARK, RAYSSA, RAYSSA_DARK],
} as const;

function tokensOf(selectors: readonly string[]): Map<string, string> {
  const merged = new Map<string, string>();
  for (const selector of selectors)
    for (const [name, value] of blocks.get(selector) ?? [])
      merged.set(name, value);
  return merged;
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [high = 0, low = 0] = [luminance(a), luminance(b)].sort(
    (x, y) => y - x,
  );
  return (high + 0.05) / (low + 0.05);
}

/** [texto ou marca, fundo, mínimo]: 4,5:1 para texto, 3:1 para bordas e gráficos. */
const PAIRS: readonly [string, string, number][] = [
  ['foreground', 'background', 4.5],
  ['foreground', 'surface', 4.5],
  ['muted', 'background', 4.5],
  ['muted', 'surface', 4.5],
  ['muted', 'surface-muted', 4.5],
  ['border-strong', 'surface', 3],
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'error', 4.5],
  ['primary-text', 'surface', 4.5],
  ['primary-text', 'primary-soft', 4.5],
  ['focus', 'background', 3],
  ['focus', 'surface', 3],
  ['on-hero', 'hero-start', 4.5],
  ['on-hero', 'hero-end', 4.5],
  ['success', 'success-soft', 4.5],
  ['warning', 'warning-soft', 4.5],
  ['error', 'error-soft', 4.5],
  ['accent', 'accent-soft', 4.5],
  ['chart-students', 'surface', 3],
  ['chart-schools', 'surface', 3],
  // Logo decorativo: o contorno do balão de trás e as linhas sobre o da frente
  // desenham a forma. O balão da frente da Padrão escura fica em 2,95:1, igual
  // ao do site, e não entra aqui.
  ['logo-secondary-stroke', 'surface', 3],
  ['logo-lines', 'logo-primary', 3],
  // O kiwi anda sobre a superfície: o corpo precisa se destacar dela.
  ['kiwi-body', 'surface', 3],
  ['kiwi-body', 'surface-muted', 3],
];

describe('tokens de cor', () => {
  it('a paleta Rayssa só redefine tokens existentes e o escuro cobre o claro', () => {
    const base = [...(blocks.get(ROOT)?.keys() ?? [])];
    const light = [...(blocks.get(RAYSSA)?.keys() ?? [])];
    const dark = [...(blocks.get(RAYSSA_DARK)?.keys() ?? [])];
    expect(light.length).toBeGreaterThan(0);
    expect(base).toEqual(expect.arrayContaining(light));
    // Sem isso, um token do bloco claro vazaria para o modo escuro.
    expect(dark.sort()).toEqual(light.sort());
  });

  it.each(Object.entries(COMBINATIONS))(
    '%s atinge o contraste mínimo da WCAG',
    (_, selectors) => {
      const tokens = tokensOf(selectors);
      const failures = PAIRS.flatMap(([text, surface, minimum]) => {
        const a = tokens.get(`--color-${text}`);
        const b = tokens.get(`--color-${surface}`);
        if (!a || !b) return [`${text}/${surface}: token ausente`];
        const ratio = contrast(a, b);
        return ratio >= minimum
          ? []
          : [`${text}/${surface}: ${ratio.toFixed(2)}:1 < ${minimum}:1`];
      });
      expect(failures).toEqual([]);
    },
  );
});
