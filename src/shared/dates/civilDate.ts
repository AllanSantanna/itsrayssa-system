/**
 * Datas civis (dia do calendário, sem fuso) no formato ISO `AAAA-MM-DD`.
 * Cálculos usam meio-dia UTC para não sofrer com horário de verão.
 */
const DAY_MS = 86_400_000;

export function todayIso(now = new Date()): string {
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}

export function isIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false;
  const date = new Date(`${value}T12:00:00Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

/** Data e hora completas (ISO 8601), como as gravadas por `toISOString`. */
export function isIsoDateTime(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) &&
    Number.isFinite(Date.parse(value))
  );
}

/** `2026-12-08` → `08/12/2026`. */
export function formatDate(iso: string): string {
  return iso.split('-').reverse().join('/');
}

export function daysBetween(later: string, earlier: string): number {
  return Math.round(
    (Date.parse(`${later}T12:00:00Z`) - Date.parse(`${earlier}T12:00:00Z`)) /
      DAY_MS,
  );
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** Mês civil `AAAA-MM` de uma data. */
export function monthOf(date: string): string {
  return date.slice(0, 7);
}

export function isIsoMonth(value: unknown): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}$/.test(value)
    ? isIsoDate(`${value}-01`)
    : false;
}

export function daysInMonth(month: string): number {
  const [year, index] = month.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(year, index, 0)).getUTCDate();
}

/** Soma meses a um mês `AAAA-MM`. */
export function addMonthsToMonth(month: string, months: number): string {
  const [year, index] = month.split('-').map(Number) as [number, number];
  const total = year * 12 + (index - 1) + months;
  return `${String(Math.floor(total / 12)).padStart(4, '0')}-${String((total % 12) + 1).padStart(2, '0')}`;
}

/**
 * Soma meses a uma data, ajustando ao último dia quando o mês de destino é
 * menor (31/01 + 1 mês = 28/02 ou 29/02).
 */
export function addMonths(date: string, months: number): string {
  const month = addMonthsToMonth(monthOf(date), months);
  const day = Math.min(Number(date.slice(8, 10)), daysInMonth(month));
  return `${month}-${String(day).padStart(2, '0')}`;
}

/** Dia `day` do mês, limitado ao último dia (dia 31 em fevereiro = 28/29). */
export function dayInMonth(month: string, day: number): string {
  return `${month}-${String(Math.min(day, daysInMonth(month))).padStart(2, '0')}`;
}

/** Meses de `from` a `to` (inclusive), em ordem. Vazio se `from > to`. */
export function monthsBetween(from: string, to: string): string[] {
  const months: string[] = [];
  for (let month = from; month <= to; month = addMonthsToMonth(month, 1))
    months.push(month);
  return months;
}

const monthNames = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];

/** `2026-12` → `dezembro de 2026`. */
export function formatMonth(month: string): string {
  return `${monthNames[Number(month.slice(5, 7)) - 1]} de ${month.slice(0, 4)}`;
}

/** `2026-12-08` → `8 de dezembro`. */
export function formatDayMonth(date: string): string {
  return `${Number(date.slice(8, 10))} de ${monthNames[Number(date.slice(5, 7)) - 1]}`;
}

/**
 * Próximo aniversário a partir de `today` (inclusive). Quem nasceu em 29/02
 * comemora em 28/02 nos anos não bissextos.
 */
export function nextBirthday(
  birthday: string,
  today: string,
): { date: string; daysUntil: number; age: number } {
  const birthYear = Number(birthday.slice(0, 4));
  let year = Number(today.slice(0, 4));
  let date = dayInMonth(
    `${year}-${birthday.slice(5, 7)}`,
    Number(birthday.slice(8, 10)),
  );
  if (date < today) {
    year += 1;
    date = dayInMonth(
      `${year}-${birthday.slice(5, 7)}`,
      Number(birthday.slice(8, 10)),
    );
  }
  return { date, daysUntil: daysBetween(date, today), age: year - birthYear };
}
