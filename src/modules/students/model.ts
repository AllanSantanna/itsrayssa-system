import {
  addDays,
  addMonths,
  daysBetween,
  isIsoDate,
  isIsoDateTime,
  nextBirthday,
} from '../../shared/dates/civilDate';
import {
  isIntegerBetween,
  isNonEmptyString,
  isOneOf,
  isRecord,
  isString,
} from '../../shared/validation';

export const STUDENT_STATUSES = ['active', 'inactive'] as const;
export type StudentStatus = (typeof STUDENT_STATUSES)[number];

export const RENEWAL_CHOICES = ['renew', 'leave'] as const;
export type RenewalChoice = (typeof RENEWAL_CHOICES)[number];

/**
 * Resposta da professora sobre a renovação de um contrato. Vale só para o
 * contrato que termina em `contractEnd`: ao mudar o contrato, a resposta
 * antiga deixa de valer sozinha.
 */
export interface RenewalDecision {
  contractEnd: string;
  choice: RenewalChoice;
}

function isRenewalDecision(value: unknown): value is RenewalDecision {
  return (
    isRecord(value) &&
    isIsoDate(value.contractEnd) &&
    isOneOf(value.choice, RENEWAL_CHOICES)
  );
}

export interface Student {
  id: string;
  name: string;
  /** Telefone ou WhatsApp, como a professora digitou. */
  phone: string;
  email: string;
  /** Data de nascimento (`AAAA-MM-DD`) ou `null` se não informada. */
  birthday: string | null;
  contractStart: string;
  /** Duração do contrato em meses. */
  contractMonths: number;
  /** Dia do mês em que a mensalidade vence (1 a 31). */
  paymentDay: number;
  monthlyFeeCents: number;
  needsInvoice: boolean;
  /** Link padrão do caderno online; pré-preenche os relatórios de aula. */
  notebookUrl: string;
  notes: string;
  /**
   * `false`: aluno sem contrato. Início e duração do contrato ficam guardados
   * sem uso, para voltar a valer se o contrato for ligado de novo.
   */
  hasContract: boolean;
  /**
   * Aluno sem contrato que paga mensalidade todo mês (escolha da professora),
   * a partir de `billingStart`, sem data de fim. Sem uso com contrato.
   */
  chargesMonthly: boolean;
  /** Início das mensalidades do aluno sem contrato (sem uso com contrato). */
  billingStart: string;
  /**
   * Lições do catálogo (ids) escolhidas para o aluno. Só elas aparecem para
   * ele; nada é atribuído sem a professora escolher.
   */
  lessonIds: string[];
  status: StudentStatus;
  /** Vai renovar ou não o contrato atual; `null` se ainda não respondeu. */
  renewal: RenewalDecision | null;
  createdAt: string;
}

export const MAX_CONTRACT_MONTHS = 60;
/** A partir de quantos dias antes do fim o contrato aparece como "vencendo". */
export const CONTRACT_WARNING_DAYS = 30;

export function isStudent(value: unknown): value is Student {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.name) &&
    isString(value.phone) &&
    isString(value.email) &&
    (value.birthday === null || isIsoDate(value.birthday)) &&
    isIsoDate(value.contractStart) &&
    isIntegerBetween(value.contractMonths, 1, MAX_CONTRACT_MONTHS) &&
    isIntegerBetween(value.paymentDay, 1, 31) &&
    isIntegerBetween(value.monthlyFeeCents, 0, 99_999_999_999) &&
    typeof value.needsInvoice === 'boolean' &&
    isString(value.notebookUrl) &&
    isString(value.notes) &&
    typeof value.hasContract === 'boolean' &&
    typeof value.chargesMonthly === 'boolean' &&
    isIsoDate(value.billingStart) &&
    Array.isArray(value.lessonIds) &&
    value.lessonIds.every(isNonEmptyString) &&
    new Set(value.lessonIds).size === value.lessonIds.length &&
    isOneOf(value.status, STUDENT_STATUSES) &&
    (value.renewal === null || isRenewalDecision(value.renewal)) &&
    isIsoDateTime(value.createdAt)
  );
}

/** Último dia do contrato: início + duração − 1 dia. */
export function contractEnd(student: Student): string {
  return addDays(addMonths(student.contractStart, student.contractMonths), -1);
}

export type ContractState =
  | { kind: 'none' }
  | { kind: 'upcoming'; end: string }
  | { kind: 'active'; end: string; daysLeft: number }
  | { kind: 'ending'; end: string; daysLeft: number }
  | { kind: 'ended'; end: string; daysAgo: number };

export function contractState(student: Student, today: string): ContractState {
  if (!student.hasContract) return { kind: 'none' };
  const end = contractEnd(student);
  if (today < student.contractStart) return { kind: 'upcoming', end };
  const daysLeft = daysBetween(end, today);
  if (daysLeft < 0) return { kind: 'ended', end, daysAgo: -daysLeft };
  return daysLeft <= CONTRACT_WARNING_DAYS
    ? { kind: 'ending', end, daysLeft }
    : { kind: 'active', end, daysLeft };
}

/** Resposta sobre a renovação do contrato atual; `null` sem resposta. */
export function renewalOf(student: Student): RenewalChoice | null {
  return student.hasContract &&
    student.renewal?.contractEnd === contractEnd(student)
    ? student.renewal.choice
    : null;
}

/** Aniversários de alunos ativos nos próximos `days` dias, do mais próximo. */
export function upcomingBirthdays(
  students: readonly Student[],
  today: string,
  days: number,
) {
  return students
    .filter((student) => student.status === 'active' && student.birthday)
    .map((student) => ({
      student,
      ...nextBirthday(student.birthday!, today),
    }))
    .filter((item) => item.daysUntil <= days)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

/** Busca por nome, e-mail ou telefone, sem acentos e sem diferenciar caixa. */
export function matchesSearch(student: Student, term: string): boolean {
  const normalize = (text: string) =>
    text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const query = normalize(term.trim());
  if (!query) return true;
  const digits = query.replace(/\D/g, '');
  return (
    normalize(student.name).includes(query) ||
    normalize(student.email).includes(query) ||
    (digits.length >= 3 && student.phone.replace(/\D/g, '').includes(digits))
  );
}

/** Iniciais para o avatar (`Ana Souza` → `AS`). */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts.at(-1)?.[0] ?? '') : '';
  return (first + last).toUpperCase();
}

export { whatsappUrl } from '../../shared/phone/phone';
