import { addMonthsToMonth } from '../../shared/dates/civilDate';
import type { PaymentRecord } from './model';
import type { SchoolPayment } from './schools';

/** Quanto entrou num mês de referência, por origem. */
export interface MonthIncome {
  month: string;
  studentsCents: number;
  schoolsCents: number;
  totalCents: number;
}

/**
 * Valores recebidos nos `count` meses que terminam em `lastMonth` (do mais
 * antigo ao mais recente), pelo mês de referência: mensalidades pagas e
 * recebimentos de escolas.
 */
export function monthlyIncome(
  payments: readonly PaymentRecord[],
  schoolPayments: readonly SchoolPayment[],
  lastMonth: string,
  count: number,
): MonthIncome[] {
  const months = Array.from({ length: count }, (_, index) =>
    addMonthsToMonth(lastMonth, index - count + 1),
  );
  const sum = (items: readonly { month: string; amountCents: number }[]) => {
    const totals = new Map<string, number>();
    for (const item of items)
      totals.set(item.month, (totals.get(item.month) ?? 0) + item.amountCents);
    return totals;
  };
  const students = sum(payments);
  const schools = sum(schoolPayments);
  return months.map((month) => {
    const studentsCents = students.get(month) ?? 0;
    const schoolsCents = schools.get(month) ?? 0;
    return {
      month,
      studentsCents,
      schoolsCents,
      totalCents: studentsCents + schoolsCents,
    };
  });
}

/**
 * Topo "redondo" do eixo e as marcas, com 4 intervalos iguais
 * (ex.: até 2.200,00 → 0, 600, 1.200, 1.800, 2.400 reais).
 */
export function axisTicks(maxCents: number): number[] {
  if (maxCents <= 0) return [0];
  const rough = maxCents / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step =
    [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      .map((factor) => factor * power)
      .find((s) => s >= rough) ?? 10 * power;
  return [0, 1, 2, 3, 4].map((index) => Math.round(index * step));
}
