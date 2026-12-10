import { describe, expect, it } from 'vitest';
import {
  easterSunday,
  nextSeasonPeriod,
  seasonPeriodOn,
  seasonPeriods,
} from './seasons';

describe('épocas com enfeite', () => {
  it('calcula o Domingo de Páscoa', () => {
    expect(easterSunday(2025)).toBe('2025-04-20');
    expect(easterSunday(2026)).toBe('2026-04-05');
    expect(easterSunday(2027)).toBe('2027-03-28');
    expect(easterSunday(2030)).toBe('2030-04-21');
  });

  it('Natal, Carnaval e São João no mês todo; Páscoa na Semana Santa', () => {
    expect(seasonPeriods(2027)).toEqual([
      // Terça de Carnaval em 9 de fevereiro de 2027.
      { season: 'carnival', start: '2027-02-01', end: '2027-02-28' },
      { season: 'easter', start: '2027-03-21', end: '2027-03-28' },
      { season: 'saojoao', start: '2027-06-01', end: '2027-06-30' },
      { season: 'christmas', start: '2027-12-01', end: '2027-12-31' },
    ]);
    // Em 2030, a terça de Carnaval cai em 5 de março.
    expect(seasonPeriods(2030)[0]).toEqual({
      season: 'carnival',
      start: '2030-03-01',
      end: '2030-03-31',
    });
  });

  it('acha a época de uma data e a próxima', () => {
    expect(seasonPeriodOn('2026-12-10')?.season).toBe('christmas');
    expect(seasonPeriodOn('2027-03-21')?.season).toBe('easter');
    expect(seasonPeriodOn('2027-03-20')).toBeNull();
    expect(seasonPeriodOn('2027-03-29')).toBeNull();
    expect(seasonPeriodOn('2027-06-30')?.season).toBe('saojoao');
    expect(nextSeasonPeriod('2026-12-10')).toEqual({
      season: 'carnival',
      start: '2027-02-01',
      end: '2027-02-28',
    });
    expect(nextSeasonPeriod('2027-04-01').season).toBe('saojoao');
  });
});
