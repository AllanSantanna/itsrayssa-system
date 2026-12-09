import { daysInMonth, isIsoDate } from './civilDate';

/** Semana começa no domingo, como nos calendários brasileiros. */
export const WEEKDAYS = [
  { short: 'D', long: 'domingo' },
  { short: 'S', long: 'segunda-feira' },
  { short: 'T', long: 'terça-feira' },
  { short: 'Q', long: 'quarta-feira' },
  { short: 'Q', long: 'quinta-feira' },
  { short: 'S', long: 'sexta-feira' },
  { short: 'S', long: 'sábado' },
] as const;

export const MONTH_SHORT = [
  'jan',
  'fev',
  'mar',
  'abr',
  'mai',
  'jun',
  'jul',
  'ago',
  'set',
  'out',
  'nov',
  'dez',
] as const;

/** Dia da semana (0 = domingo) de uma data `AAAA-MM-DD`. */
export function weekdayOf(date: string): number {
  return new Date(
    Date.UTC(
      Number(date.slice(0, 4)),
      Number(date.slice(5, 7)) - 1,
      Number(date.slice(8, 10)),
    ),
  ).getUTCDay();
}

/** Semanas do mês (`AAAA-MM`); dias de fora do mês são `null`. */
export function monthWeeks(month: string): (string | null)[][] {
  const first = `${month}-01`;
  const cells: (string | null)[] = Array.from(
    { length: weekdayOf(first) },
    () => null,
  );
  for (let day = 1; day <= daysInMonth(month); day++)
    cells.push(`${month}-${String(day).padStart(2, '0')}`);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (string | null)[][] = [];
  for (let index = 0; index < cells.length; index += 7)
    weeks.push(cells.slice(index, index + 7));
  return weeks;
}

/** Máscara enquanto digita: `15031995` → `15/03/1995`. */
export function maskDate(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** `15/03/1995` → `1995-03-15`; `null` se incompleta ou inexistente. */
export function parseTypedDate(text: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text);
  if (!match) return null;
  const iso = `${match[3]}-${match[2]}-${match[1]}`;
  return isIsoDate(iso) ? iso : null;
}

/** Data dentro dos limites (limites ausentes não restringem). */
export function isWithin(
  date: string,
  min: string | undefined,
  max: string | undefined,
): boolean {
  return (
    (min === undefined || date >= min) && (max === undefined || date <= max)
  );
}

/** Aproxima a data dos limites. */
export function clampDate(
  date: string,
  min: string | undefined,
  max: string | undefined,
): string {
  if (min !== undefined && date < min) return min;
  if (max !== undefined && date > max) return max;
  return date;
}
