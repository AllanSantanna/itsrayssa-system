import { describe, expect, it } from 'vitest';
import {
  addDays,
  daysBetween,
  formatDate,
  isIsoDate,
  isIsoDateTime,
  todayIso,
} from './civilDate';

describe('datas civis', () => {
  it('usa o dia local, sem converter para UTC', () => {
    expect(todayIso(new Date(2026, 11, 8, 23, 59))).toBe('2026-12-08');
  });

  it('valida datas reais', () => {
    expect(isIsoDate('2024-02-29')).toBe(true);
    expect(isIsoDate('2026-02-29')).toBe(false);
    expect(isIsoDate('08/12/2026')).toBe(false);
    expect(isIsoDate(20261208)).toBe(false);
  });

  it('valida data e hora ISO', () => {
    expect(isIsoDateTime('2026-12-08T15:30:00.000Z')).toBe(true);
    expect(isIsoDateTime('2026-12-08')).toBe(false);
  });

  it('formata no padrão brasileiro', () => {
    expect(formatDate('2026-12-08')).toBe('08/12/2026');
  });

  it('conta e soma dias atravessando meses e anos', () => {
    expect(daysBetween('2027-01-02', '2026-12-30')).toBe(3);
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
});

describe('meses e aniversários', () => {
  it('soma meses ajustando o fim do mês', async () => {
    const { addMonths, addMonthsToMonth, dayInMonth, monthsBetween } =
      await import('./civilDate');
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonthsToMonth('2026-11', 3)).toBe('2027-02');
    expect(dayInMonth('2026-02', 31)).toBe('2026-02-28');
    expect(monthsBetween('2026-11', '2027-01')).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
    ]);
    expect(monthsBetween('2027-01', '2026-11')).toEqual([]);
  });

  it('calcula o próximo aniversário e a idade', async () => {
    const { nextBirthday } = await import('./civilDate');
    expect(nextBirthday('1995-12-20', '2026-12-08')).toEqual({
      date: '2026-12-20',
      daysUntil: 12,
      age: 31,
    });
    expect(nextBirthday('1995-12-08', '2026-12-08').daysUntil).toBe(0);
    expect(nextBirthday('1990-01-05', '2026-12-08')).toMatchObject({
      date: '2027-01-05',
      age: 37,
    });
    expect(nextBirthday('2000-02-29', '2026-01-01').date).toBe('2026-02-28');
  });

  it('formata mês e dia por extenso', async () => {
    const { formatMonth, formatDayMonth } = await import('./civilDate');
    expect(formatMonth('2026-03')).toBe('março de 2026');
    expect(formatDayMonth('2026-12-08')).toBe('8 de dezembro');
  });
});
