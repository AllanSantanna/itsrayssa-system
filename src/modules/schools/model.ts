import { isIsoDate, isIsoDateTime } from '../../shared/dates/civilDate';
import {
  isIntegerBetween,
  isNonEmptyString,
  isOneOf,
  isRecord,
  isString,
} from '../../shared/validation';

export const SCHOOL_STATUSES = ['active', 'inactive'] as const;
export type SchoolStatus = (typeof SCHOOL_STATUSES)[number];

/** Escola de inglês que paga a professora pelas aulas dadas lá. */
export interface School {
  id: string;
  name: string;
  /** Pessoa da escola que cuida dos pagamentos. */
  contactName: string;
  /** Telefone ou WhatsApp do contato, como a professora digitou. */
  phone: string;
  email: string;
  /** CNPJ formatado (`00.000.000/0000-00`) ou vazio. */
  cnpj: string;
  address: string;
  /** Início da parceria: a partir deste mês a escola tem pagamento previsto. */
  startDate: string;
  /** Valor combinado por mês; `0` quando o valor muda todo mês (sem previsto). */
  monthlyFeeCents: number;
  /** Dia do mês em que a escola costuma pagar (1 a 31). */
  paymentDay: number;
  /** Os recebimentos desta escola entram na lista de notas a emitir. */
  needsInvoice: boolean;
  notes: string;
  status: SchoolStatus;
  createdAt: string;
}

export function isSchool(value: unknown): value is School {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isString(value.contactName) &&
    isString(value.phone) &&
    isString(value.email) &&
    isString(value.cnpj) &&
    isString(value.address) &&
    isIsoDate(value.startDate) &&
    isIntegerBetween(value.monthlyFeeCents, 0, 99_999_999_999) &&
    isIntegerBetween(value.paymentDay, 1, 31) &&
    typeof value.needsInvoice === 'boolean' &&
    isString(value.notes) &&
    isOneOf(value.status, SCHOOL_STATUSES) &&
    isIsoDateTime(value.createdAt)
  );
}

/** Formata o CNPJ enquanto digita: `12345678000190` → `12.345.678/0001-90`. */
export function formatCnpj(text: string): string {
  const digits = text.replace(/\D/g, '').slice(0, 14);
  const parts = [
    digits.slice(0, 2),
    digits.slice(2, 5),
    digits.slice(5, 8),
    digits.slice(8, 12),
    digits.slice(12, 14),
  ];
  let result = parts[0]!;
  if (parts[1]) result += `.${parts[1]}`;
  if (parts[2]) result += `.${parts[2]}`;
  if (parts[3]) result += `/${parts[3]}`;
  if (parts[4]) result += `-${parts[4]}`;
  return result;
}

/** CNPJ com os 14 dígitos e dígitos verificadores corretos. */
export function isValidCnpj(text: string): boolean {
  const digits = text.replace(/\D/g, '');
  if (!/^\d{14}$/.test(digits) || /^(\d)\1{13}$/.test(digits)) return false;
  const check = (length: number) => {
    const weights =
      length === 12
        ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = weights.reduce(
      (total, weight, index) => total + weight * Number(digits[index]),
      0,
    );
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  return check(12) === Number(digits[12]) && check(13) === Number(digits[13]);
}

/** Busca por nome da escola, contato, e-mail ou telefone, sem acentos. */
export function matchesSchoolSearch(school: School, term: string): boolean {
  const normalize = (text: string) =>
    text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const query = normalize(term.trim());
  if (!query) return true;
  const digits = query.replace(/\D/g, '');
  return (
    normalize(school.name).includes(query) ||
    normalize(school.contactName).includes(query) ||
    normalize(school.email).includes(query) ||
    (digits.length >= 3 && school.phone.replace(/\D/g, '').includes(digits))
  );
}
