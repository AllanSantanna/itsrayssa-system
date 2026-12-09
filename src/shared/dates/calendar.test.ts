import { describe, expect, it } from 'vitest';
import {
  clampDate,
  maskDate,
  monthWeeks,
  parseTypedDate,
  weekdayOf,
} from './calendar';

describe('calendário', () => {
  it('sabe o dia da semana', () => {
    expect(weekdayOf('2026-12-08')).toBe(2); // terça-feira
    expect(weekdayOf('2026-11-01')).toBe(0); // domingo
  });

  it('monta as semanas do mês começando no domingo', () => {
    const weeks = monthWeeks('2026-12');
    expect(weeks[0]).toEqual([
      null,
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
    ]);
    expect(weeks.at(-1)?.filter(Boolean).at(-1)).toBe('2026-12-31');
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(monthWeeks('2027-02').flat().filter(Boolean)).toHaveLength(28);
  });

  it('aplica a máscara dd/mm/aaaa enquanto digita', () => {
    expect(maskDate('1')).toBe('1');
    expect(maskDate('150')).toBe('15/0');
    expect(maskDate('15031995')).toBe('15/03/1995');
    expect(maskDate('15/03/1995 extra 12')).toBe('15/03/1995');
  });

  it('lê só datas completas e existentes', () => {
    expect(parseTypedDate('15/03/1995')).toBe('1995-03-15');
    expect(parseTypedDate('31/02/2026')).toBeNull();
    expect(parseTypedDate('15/03')).toBeNull();
  });

  it('respeita os limites', () => {
    expect(clampDate('2027-01-10', undefined, '2026-12-08')).toBe('2026-12-08');
    expect(clampDate('2026-01-10', '2026-02-01', undefined)).toBe('2026-02-01');
  });
});
