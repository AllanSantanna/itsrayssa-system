/**
 * Dinheiro sempre em centavos inteiros (number seguro), nunca em float.
 * A conversão de texto não usa multiplicação em ponto flutuante.
 */
const MAX_CENTS = 99_999_999_999; // R$ 999.999.999,99

export function formatCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

/** Valor decimal canônico (`150.5`, `150,50`) → centavos; `null` se inválido. */
export function decimalToCents(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  const match = normalized.match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return null;
  const cents =
    Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents <= MAX_CENTS ? cents : null;
}

/** Centavos → decimal canônico com duas casas (`15050` → `150.50`). */
export function centsToDecimal(cents: number): string {
  const digits = String(cents).padStart(3, '0');
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

/**
 * Divide um total em `parts` parcelas iguais; os centavos que sobram ficam
 * nas primeiras (`100` em 3 → 34, 33, 33). A soma é sempre o total.
 */
export function splitCents(total: number, parts: number): number[] {
  const base = Math.floor(total / parts);
  const rest = total % parts;
  return Array.from({ length: parts }, (_, index) =>
    index < rest ? base + 1 : base,
  );
}

/**
 * Máscara de digitação: os dígitos preenchem da direita para a esquerda
 * (`1`, `12`, `125` → R$ 0,01, R$ 0,12, R$ 1,25). Sem dígitos, `null`.
 */
export function centsFromTyping(text: string): number | null {
  const digits = text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!digits) return null;
  const cents = Number(digits);
  return cents <= MAX_CENTS ? cents : MAX_CENTS;
}

const compact = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
});

/** Valor curto para eixos de gráfico: `150000` → `R$ 1,5 mil`. */
export function formatCentsCompact(cents: number): string {
  return compact.format(cents / 100).replace(/\u00a0/g, ' ');
}
