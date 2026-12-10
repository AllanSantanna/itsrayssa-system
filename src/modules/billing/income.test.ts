import { describe, expect, it } from 'vitest';
import { axisTicks, monthlyIncome } from './income';

describe('ganhos por mês', () => {
  it('soma mensalidades e escolas pelo mês de referência', () => {
    const payment = {
      studentId: 'aluno-1',
      paidOn: '2026-12-05',
      invoiceIssued: false,
    };
    const income = monthlyIncome(
      [
        { ...payment, id: 'p1', month: '2026-12', amountCents: 40000 },
        { ...payment, id: 'p2', month: '2026-12', amountCents: 10000 },
        { ...payment, id: 'p3', month: '2026-10', amountCents: 5000 },
        { ...payment, id: 'p4', month: '2025-01', amountCents: 99 },
      ],
      [
        {
          id: 'r1',
          schoolId: 'escola-1',
          month: '2026-12',
          amountCents: 120000,
          receivedOn: '2026-12-10',
          description: '',
          invoiceIssued: false,
        },
      ],
      '2026-12',
      3,
    );
    expect(income).toEqual([
      {
        month: '2026-10',
        studentsCents: 5000,
        schoolsCents: 0,
        totalCents: 5000,
      },
      { month: '2026-11', studentsCents: 0, schoolsCents: 0, totalCents: 0 },
      {
        month: '2026-12',
        studentsCents: 50000,
        schoolsCents: 120000,
        totalCents: 170000,
      },
    ]);
  });

  it('arredonda o eixo em 4 intervalos iguais', () => {
    expect(axisTicks(0)).toEqual([0]);
    expect(axisTicks(220000)).toEqual([0, 60000, 120000, 180000, 240000]);
    expect(axisTicks(173000)).toEqual([0, 50000, 100000, 150000, 200000]);
    expect(axisTicks(40000)).toEqual([0, 10000, 20000, 30000, 40000]);
    expect(axisTicks(90000)).toEqual([0, 25000, 50000, 75000, 100000]);
  });
});
