import {
  dayInMonth,
  isIsoDate,
  isIsoMonth,
  monthOf,
  monthsBetween,
} from '../../shared/dates/civilDate';
import {
  isIntegerBetween,
  isNonEmptyString,
  isRecord,
  isString,
} from '../../shared/validation';
import type { School } from '../schools/model';

/** Valor recebido de uma escola, referente a um mês. */
export interface SchoolPayment {
  id: string;
  schoolId: string;
  /** Mês de referência `AAAA-MM`. */
  month: string;
  amountCents: number;
  receivedOn: string;
  /** Ex.: "Aulas de novembro"; pode ficar vazio. */
  description: string;
  invoiceIssued: boolean;
}

export function isSchoolPayment(value: unknown): value is SchoolPayment {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.schoolId) &&
    isIsoMonth(value.month) &&
    isIntegerBetween(value.amountCents, 0, 99_999_999_999) &&
    isIsoDate(value.receivedOn) &&
    isString(value.description) &&
    typeof value.invoiceIssued === 'boolean'
  );
}

/** Recebimento com a escola, pronto para listar. */
export interface SchoolReceipt {
  school: School;
  payment: SchoolPayment;
  /** A escola pede NF e ela ainda não foi emitida. */
  invoicePending: boolean;
}

function receiptsOf(
  schools: readonly School[],
  payments: readonly SchoolPayment[],
): SchoolReceipt[] {
  const byId = new Map(schools.map((school) => [school.id, school]));
  return payments.flatMap((payment) => {
    const school = byId.get(payment.schoolId);
    return school
      ? [
          {
            school,
            payment,
            invoicePending: school.needsInvoice && !payment.invoiceIssued,
          },
        ]
      : [];
  });
}

/** Recebimentos de escolas de um mês, por data e nome da escola. */
export function schoolReceiptsForMonth(
  schools: readonly School[],
  payments: readonly SchoolPayment[],
  month: string,
): SchoolReceipt[] {
  return receiptsOf(
    schools,
    payments.filter((payment) => payment.month === month),
  ).sort(
    (a, b) =>
      a.payment.receivedOn.localeCompare(b.payment.receivedOn) ||
      a.school.name.localeCompare(b.school.name, 'pt-BR'),
  );
}

/** Recebimentos de escolas que pedem NF ainda não emitida, do mais antigo. */
export function schoolInvoicesToIssue(
  schools: readonly School[],
  payments: readonly SchoolPayment[],
): SchoolReceipt[] {
  return receiptsOf(schools, payments)
    .filter((receipt) => receipt.invoicePending)
    .sort((a, b) => a.payment.receivedOn.localeCompare(b.payment.receivedOn));
}

/** Soma dos valores recebidos. */
export function receiptsTotal(receipts: readonly SchoolReceipt[]): number {
  return receipts.reduce(
    (total, receipt) => total + receipt.payment.amountCents,
    0,
  );
}

export type SchoolChargeStatus = 'paid' | 'pending' | 'late';

/** Pagamento de uma escola num mês: previsto, recebido e situação. */
export interface SchoolCharge {
  school: School;
  month: string;
  dueDate: string;
  /** Valor combinado; `0` quando a escola não tem valor fixo. */
  expectedCents: number;
  receivedCents: number;
  receipts: SchoolPayment[];
  /** Recebido quando há ao menos um recebimento no mês. */
  status: SchoolChargeStatus;
}

/**
 * Meses com pagamento previsto: do início da parceria ao mês atual, só para
 * escola ativa com valor combinado.
 */
export function schoolBillingMonths(school: School, today: string): string[] {
  if (school.status !== 'active' || school.monthlyFeeCents === 0) return [];
  return monthsBetween(monthOf(school.startDate), monthOf(today));
}

function chargeOf(
  school: School,
  month: string,
  payments: readonly SchoolPayment[],
  today: string,
): SchoolCharge {
  const receipts = payments
    .filter(
      (payment) => payment.schoolId === school.id && payment.month === month,
    )
    .sort((a, b) => a.receivedOn.localeCompare(b.receivedOn));
  const dueDate = dayInMonth(month, school.paymentDay);
  return {
    school,
    month,
    dueDate,
    expectedCents: school.monthlyFeeCents,
    receivedCents: receipts.reduce(
      (total, item) => total + item.amountCents,
      0,
    ),
    receipts,
    status: receipts.length > 0 ? 'paid' : today > dueDate ? 'late' : 'pending',
  };
}

/**
 * Pagamentos das escolas num mês: as que têm pagamento previsto no mês e
 * as que tiveram algum recebimento nele. Ordem: vencimento, depois nome.
 */
export function schoolChargesForMonth(
  schools: readonly School[],
  payments: readonly SchoolPayment[],
  month: string,
  today: string,
): SchoolCharge[] {
  return schools
    .filter(
      (school) =>
        schoolBillingMonths(school, today).includes(month) ||
        payments.some(
          (payment) =>
            payment.schoolId === school.id && payment.month === month,
        ),
    )
    .map((school) => chargeOf(school, month, payments, today))
    .sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) ||
        a.school.name.localeCompare(b.school.name, 'pt-BR'),
    );
}

/** Todos os meses de uma escola (previstos e com recebimento), do mais recente. */
export function chargesOfSchool(
  school: School,
  payments: readonly SchoolPayment[],
  today: string,
): SchoolCharge[] {
  const months = new Set([
    ...schoolBillingMonths(school, today),
    ...payments
      .filter((payment) => payment.schoolId === school.id)
      .map((payment) => payment.month),
  ]);
  return [...months]
    .sort()
    .reverse()
    .map((month) => chargeOf(school, month, payments, today));
}

/** Pagamentos de escolas ainda não recebidos (a vencer e atrasados). */
export function openSchoolCharges(
  schools: readonly School[],
  payments: readonly SchoolPayment[],
  today: string,
): SchoolCharge[] {
  return schools
    .flatMap((school) => chargesOfSchool(school, payments, today))
    .filter((charge) => charge.status !== 'paid')
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/**
 * Totais das escolas num mês, no mesmo formato de `monthTotals`: o previsto
 * de um mês recebido é o valor que de fato entrou.
 */
export function schoolMonthTotals(charges: readonly SchoolCharge[]) {
  const paid = charges.filter((charge) => charge.status === 'paid');
  const open = charges.filter((charge) => charge.status !== 'paid');
  const receivedCents = paid.reduce((total, c) => total + c.receivedCents, 0);
  const openCents = open.reduce((total, c) => total + c.expectedCents, 0);
  return {
    expectedCents: receivedCents + openCents,
    receivedCents,
    openCents,
    lateCount: open.filter((charge) => charge.status === 'late').length,
  };
}

type Totals = ReturnType<typeof schoolMonthTotals>;

/** Soma os totais de mensalidades e de escolas do mesmo mês. */
export function addTotals(a: Totals, b: Totals): Totals {
  return {
    expectedCents: a.expectedCents + b.expectedCents,
    receivedCents: a.receivedCents + b.receivedCents,
    openCents: a.openCents + b.openCents,
    lateCount: a.lateCount + b.lateCount,
  };
}
