import {
  daysInMonth,
  formatDate,
  isIsoDate,
} from '../../shared/dates/civilDate';
import { isNonEmptyString, isRecord, isString } from '../../shared/validation';

/**
 * Férias da professora: um período, do primeiro ao último dia, em que ela
 * não dá aula. Só aparece no calendário; as mensalidades não mudam.
 */
export interface TimeOff {
  id: string;
  /** Primeiro dia de férias `AAAA-MM-DD`. */
  start: string;
  /** Último dia de férias (igual ou depois de `start`). */
  end: string;
  /** Ex.: "Viagem de fim de ano"; pode ficar vazio. */
  description: string;
}

export function isTimeOff(value: unknown): value is TimeOff {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isIsoDate(value.start) &&
    isIsoDate(value.end) &&
    value.start <= value.end &&
    isString(value.description)
  );
}

/** Os períodos têm algum dia em comum. */
function overlaps(a: TimeOff, b: TimeOff): boolean {
  return a.start <= b.end && b.start <= a.end;
}

/** Período já gravado que tem dias em comum com `period` (outro registro). */
export function overlappingTimeOff(
  periods: readonly TimeOff[],
  period: TimeOff,
): TimeOff | undefined {
  return periods.find(
    (item) => item.id !== period.id && overlaps(item, period),
  );
}

/** Nenhum par de períodos tem dias em comum. */
export function hasNoOverlap(periods: readonly TimeOff[]): boolean {
  return periods.every((period) => !overlappingTimeOff(periods, period));
}

/** Período de férias que inclui a data, se houver. */
export function timeOffOn(
  periods: readonly TimeOff[],
  date: string,
): TimeOff | undefined {
  return periods.find((period) => period.start <= date && date <= period.end);
}

/** Períodos com ao menos um dia no mês `AAAA-MM`, do primeiro ao último. */
export function timeOffInMonth(
  periods: readonly TimeOff[],
  month: string,
): TimeOff[] {
  const first = `${month}-01`;
  const last = `${month}-${String(daysInMonth(month)).padStart(2, '0')}`;
  return periods
    .filter((period) => period.start <= last && first <= period.end)
    .sort((a, b) => a.start.localeCompare(b.start));
}

/** Texto do período: "20/12/2026 a 05/01/2027" ou só o dia. */
export function timeOffRange(period: TimeOff): string {
  return period.start === period.end
    ? formatDate(period.start)
    : `${formatDate(period.start)} a ${formatDate(period.end)}`;
}
