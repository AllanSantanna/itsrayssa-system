import { addDays, daysInMonth, monthOf } from '../../shared/dates/civilDate';

/**
 * Épocas com enfeite. Natal, Carnaval e São João enfeitam o mês inteiro; a
 * Páscoa, a Semana Santa (do Domingo de Ramos ao Domingo de Páscoa).
 */
export const SEASONS = [
  { value: 'christmas', label: 'Natal' },
  { value: 'carnival', label: 'Carnaval' },
  { value: 'easter', label: 'Páscoa' },
  { value: 'saojoao', label: 'São João' },
] as const;
export type Season = (typeof SEASONS)[number]['value'];

export interface SeasonPeriod {
  season: Season;
  /** Primeiro e último dia com enfeite (datas ISO, inclusive). */
  start: string;
  end: string;
}

export function seasonLabel(season: Season): string {
  return SEASONS.find((item) => item.value === season)!.label;
}

/** Domingo de Páscoa no calendário gregoriano (algoritmo de Meeus/Jones/Butcher). */
export function easterSunday(year: number): string {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function wholeMonth(season: Season, month: string): SeasonPeriod {
  return {
    season,
    start: `${month}-01`,
    end: `${month}-${String(daysInMonth(month)).padStart(2, '0')}`,
  };
}

/**
 * Períodos do ano, em ordem. O Carnaval enfeita o mês da terça-feira de
 * Carnaval (47 dias antes da Páscoa): fevereiro ou março, conforme o ano.
 * Os períodos nunca se sobrepõem: com Carnaval em março, a Páscoa cai depois
 * de 17 de abril.
 */
export function seasonPeriods(year: number): SeasonPeriod[] {
  const easter = easterSunday(year);
  return [
    wholeMonth('carnival', monthOf(addDays(easter, -47))),
    { season: 'easter', start: addDays(easter, -7), end: easter },
    wholeMonth('saojoao', `${year}-06`),
    wholeMonth('christmas', `${year}-12`),
  ];
}

/** Período com enfeite que inclui a data; `null` fora das épocas. */
export function seasonPeriodOn(date: string): SeasonPeriod | null {
  return (
    seasonPeriods(Number(date.slice(0, 4))).find(
      (period) => period.start <= date && date <= period.end,
    ) ?? null
  );
}

/** Próximo período que ainda vai começar depois da data. */
export function nextSeasonPeriod(date: string): SeasonPeriod {
  const year = Number(date.slice(0, 4));
  return [...seasonPeriods(year), ...seasonPeriods(year + 1)].find(
    (period) => period.start > date,
  )!;
}
