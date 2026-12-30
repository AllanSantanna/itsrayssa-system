import {
  addMonths,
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
} from '../../shared/validation';
import { contractEnd, matchesSearch, type Student } from '../students/model';

/** Mensalidade recebida (registro do pagamento de um mês). */
export interface PaymentRecord {
  id: string;
  studentId: string;
  /** Mês de referência `AAAA-MM`. */
  month: string;
  amountCents: number;
  paidOn: string;
  invoiceIssued: boolean;
}

export function isPaymentRecord(value: unknown): value is PaymentRecord {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.studentId) &&
    isIsoMonth(value.month) &&
    isIntegerBetween(value.amountCents, 0, 99_999_999_999) &&
    isIsoDate(value.paidOn) &&
    typeof value.invoiceIssued === 'boolean'
  );
}

/** Mês em que o aluno está de férias e não paga a mensalidade. */
export interface VacationMonth {
  id: string;
  studentId: string;
  /** Mês de referência `AAAA-MM`. */
  month: string;
}

export function isVacationMonth(value: unknown): value is VacationMonth {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.studentId) &&
    isIsoMonth(value.month)
  );
}

/** Registros financeiros dos alunos (o `AppData` atende a esta forma). */
export interface Ledger {
  payments: readonly PaymentRecord[];
  vacations: readonly VacationMonth[];
}

export type ChargeStatus = 'paid' | 'pending' | 'late' | 'vacation';

/** Mensalidade de um aluno num mês: esperada, paga, atrasada ou de férias. */
export interface Charge {
  student: Student;
  month: string;
  dueDate: string;
  amountCents: number;
  status: ChargeStatus;
  payment: PaymentRecord | null;
  /** Paga, o aluno precisa de NF e ela ainda não foi emitida. */
  invoicePending: boolean;
}

/**
 * Meses cobrados de um aluno, sem passar do mês atual. Com contrato: do mês
 * de início ao mês do fim do contrato. Sem contrato: só se a professora marcou
 * que ele gera mensalidade, do mês de início das mensalidades em diante.
 * Aluno inativo não gera cobrança nova.
 */
export function billingMonths(student: Student, today: string): string[] {
  if (student.status !== 'active') return [];
  if (!student.hasContract)
    return student.chargesMonthly
      ? monthsBetween(monthOf(student.billingStart), monthOf(today))
      : [];
  const last = [monthOf(contractEnd(student)), monthOf(today)].sort()[0]!;
  return monthsBetween(monthOf(student.contractStart), last);
}

/** Até quantos meses à frente o aluno sem data de fim pode antecipar. */
export const MAX_ADVANCE_MONTHS = 12;

/**
 * Meses futuros que o aluno pode pagar antecipado, em ordem: depois do mês
 * atual, ainda sem pagamento nem férias. Com contrato, até o mês do fim dele;
 * sem contrato, até `MAX_ADVANCE_MONTHS` à frente.
 */
export function advanceMonths(
  student: Student,
  ledger: Ledger,
  today: string,
): string[] {
  const until = student.hasContract
    ? contractEnd(student)
    : addMonths(today, MAX_ADVANCE_MONTHS);
  const paid = paymentIndex(ledger.payments);
  const vacations = vacationIndex(ledger.vacations);
  return billingMonths(student, until).filter((month) => {
    const key = `${student.id}|${month}`;
    return month > monthOf(today) && !paid.has(key) && !vacations.has(key);
  });
}

function chargeOf(
  student: Student,
  month: string,
  payment: PaymentRecord | undefined,
  vacation: boolean,
  today: string,
): Charge {
  const dueDate = dayInMonth(month, student.paymentDay);
  return {
    student,
    month,
    dueDate,
    amountCents: payment?.amountCents ?? student.monthlyFeeCents,
    status: payment
      ? 'paid'
      : vacation
        ? 'vacation'
        : today > dueDate
          ? 'late'
          : 'pending',
    payment: payment ?? null,
    invoicePending: !!payment && student.needsInvoice && !payment.invoiceIssued,
  };
}

function paymentIndex(payments: readonly PaymentRecord[]) {
  return new Map(
    payments.map((payment) => [
      `${payment.studentId}|${payment.month}`,
      payment,
    ]),
  );
}

function vacationIndex(vacations: readonly VacationMonth[]) {
  return new Set(
    vacations.map((vacation) => `${vacation.studentId}|${vacation.month}`),
  );
}

/**
 * Cobranças de um mês: alunos ativos com o mês no período cobrado e
 * qualquer pagamento registrado no mês (mesmo de aluno inativo).
 */
export function chargesForMonth(
  students: readonly Student[],
  ledger: Ledger,
  month: string,
  today: string,
): Charge[] {
  const paid = paymentIndex(ledger.payments);
  const vacations = vacationIndex(ledger.vacations);
  return students
    .filter(
      (student) =>
        paid.has(`${student.id}|${month}`) ||
        billingMonths(student, today).includes(month),
    )
    .map((student) => {
      const key = `${student.id}|${month}`;
      return chargeOf(student, month, paid.get(key), vacations.has(key), today);
    })
    .sort((a, b) =>
      a.dueDate === b.dueDate
        ? a.student.name.localeCompare(b.student.name, 'pt-BR')
        : a.dueDate.localeCompare(b.dueDate),
    );
}

/** Todas as cobranças de um aluno (pagas e em aberto), do mês mais recente. */
export function chargesOfStudent(
  student: Student,
  ledger: Ledger,
  today: string,
): Charge[] {
  const own = ledger.payments.filter(
    (payment) => payment.studentId === student.id,
  );
  const paid = paymentIndex(own);
  const vacations = vacationIndex(ledger.vacations);
  const months = new Set([
    ...billingMonths(student, today),
    ...own.map((payment) => payment.month),
  ]);
  return [...months]
    .sort()
    .reverse()
    .map((month) => {
      const key = `${student.id}|${month}`;
      return chargeOf(student, month, paid.get(key), vacations.has(key), today);
    });
}

/** Mensalidade que ainda espera pagamento (pendente ou atrasada). */
export function isOpen(charge: Charge): boolean {
  return charge.status === 'pending' || charge.status === 'late';
}

/** Cobranças em aberto (pendentes e atrasadas) de todos os alunos. */
export function openCharges(
  students: readonly Student[],
  ledger: Ledger,
  today: string,
): Charge[] {
  return students
    .flatMap((student) => chargesOfStudent(student, ledger, today))
    .filter(isOpen)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
}

/** Pagamentos que pedem nota fiscal ainda não emitida. */
export function invoicesToIssue(
  students: readonly Student[],
  payments: readonly PaymentRecord[],
): Charge[] {
  const byId = new Map(students.map((student) => [student.id, student]));
  return payments
    .filter((payment) => {
      const student = byId.get(payment.studentId);
      return student?.needsInvoice && !payment.invoiceIssued;
    })
    .map((payment) => ({
      student: byId.get(payment.studentId)!,
      month: payment.month,
      dueDate: dayInMonth(
        payment.month,
        byId.get(payment.studentId)!.paymentDay,
      ),
      amountCents: payment.amountCents,
      status: 'paid' as const,
      payment,
      invoicePending: true,
    }))
    .sort((a, b) => a.payment.paidOn.localeCompare(b.payment.paidOn));
}

/** Totais de um mês: previsto, recebido e em aberto. Férias não contam. */
export function monthTotals(charges: readonly Charge[]) {
  const sum = (items: readonly Charge[]) =>
    items.reduce((total, charge) => total + charge.amountCents, 0);
  const paid = charges.filter((charge) => charge.status === 'paid');
  const open = charges.filter(isOpen);
  return {
    expectedCents: sum(paid) + sum(open),
    receivedCents: sum(paid),
    openCents: sum(open),
    lateCount: open.filter((charge) => charge.status === 'late').length,
  };
}

/** Filtros da lista de mensalidades do mês. */
export const CHARGE_FILTERS = [
  'all',
  'open',
  'late',
  'paid',
  'invoice',
] as const;
export type ChargeFilter = (typeof CHARGE_FILTERS)[number];

export const CHARGE_ORDERS = ['due', 'name'] as const;
export type ChargeOrder = (typeof CHARGE_ORDERS)[number];

function matchesFilter(charge: Charge, filter: ChargeFilter): boolean {
  switch (filter) {
    case 'all':
      return true;
    case 'open':
      return isOpen(charge);
    case 'late':
      return charge.status === 'late';
    case 'paid':
      return charge.status === 'paid';
    case 'invoice':
      return charge.invoicePending;
  }
}

/** Quantas mensalidades cada filtro mostra (para os rótulos). */
export function countByFilter(
  charges: readonly Charge[],
): Record<ChargeFilter, number> {
  const counts: Record<ChargeFilter, number> = {
    all: 0,
    open: 0,
    late: 0,
    paid: 0,
    invoice: 0,
  };
  for (const charge of charges)
    for (const filter of CHARGE_FILTERS)
      if (matchesFilter(charge, filter)) counts[filter] += 1;
  return counts;
}

/**
 * Mensalidades que atendem ao filtro e à busca (nome, e-mail ou telefone do
 * aluno), na ordem pedida: vencimento (depois nome) ou nome (depois mês).
 */
export function filterCharges(
  charges: readonly Charge[],
  filter: ChargeFilter,
  term: string,
  order: ChargeOrder,
): Charge[] {
  const byName = (a: Charge, b: Charge) =>
    a.student.name.localeCompare(b.student.name, 'pt-BR');
  return charges
    .filter(
      (charge) =>
        matchesFilter(charge, filter) && matchesSearch(charge.student, term),
    )
    .sort((a, b) =>
      order === 'name'
        ? byName(a, b) || a.month.localeCompare(b.month)
        : a.dueDate.localeCompare(b.dueDate) || byName(a, b),
    );
}

/** Situação que dá o tom de um dia no calendário de pagamentos. */
export type DayTone = 'late' | 'pending' | 'paid' | 'vacation';

/** Vencimentos de um dia do calendário de pagamentos. */
export interface PaymentDay {
  date: string;
  charges: Charge[];
  /** O caso mais urgente do dia: atrasada, a vencer, paga ou férias. */
  tone: DayTone;
}

/** Tons do calendário, do mais urgente ao menos urgente. */
export const DAY_TONES: readonly DayTone[] = [
  'late',
  'pending',
  'paid',
  'vacation',
];

/**
 * Mensalidades agrupadas pelo dia de vencimento, para o calendário do mês.
 * Cada dia leva o tom do caso mais urgente.
 */
export function paymentDays(
  charges: readonly Charge[],
): Map<string, PaymentDay> {
  const days = new Map<string, PaymentDay>();
  for (const charge of charges) {
    const day = days.get(charge.dueDate);
    const items = [...(day?.charges ?? []), charge];
    const tone =
      DAY_TONES.find((candidate) =>
        items.some((item) => item.status === candidate),
      ) ?? 'paid';
    days.set(charge.dueDate, { date: charge.dueDate, charges: items, tone });
  }
  return days;
}
