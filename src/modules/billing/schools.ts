import { isIsoDate, isIsoMonth } from '../../shared/dates/civilDate';
import {
  isIntegerBetween,
  isNonEmptyString,
  isRecord,
  isString,
} from '../../shared/validation';

/** Escola de inglês que paga a professora pelas aulas dadas lá. */
export interface School {
  id: string;
  name: string;
  /** Os recebimentos desta escola entram na lista de notas a emitir. */
  needsInvoice: boolean;
}

export function isSchool(value: unknown): value is School {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    typeof value.needsInvoice === 'boolean'
  );
}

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
