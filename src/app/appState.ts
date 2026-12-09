import { isPaymentRecord, type PaymentRecord } from '../modules/billing/model';
import {
  isCurriculumLesson,
  type CurriculumLesson,
} from '../modules/curriculum/model';
import { isLessonReport, type LessonReport } from '../modules/lessons/model';
import { isStudent, type Student } from '../modules/students/model';
import { isIsoDateTime } from '../shared/dates/civilDate';
import type { StateSchema } from '../shared/storage/stateRepository';
import { hasUniqueIds, isRecord } from '../shared/validation';

/**
 * Estado canônico do sistema, gravado só neste aparelho.
 *
 * Enquanto o sistema não for publicado, o formato pode mudar sem migração;
 * depois da primeira publicação, toda mudança aumenta APP_STATE_VERSION e
 * ganha migração testada (docs/architecture/persistence.md).
 */
export const APP_STATE_VERSION = 1;
export const DATABASE_NAME = 'itsrayssa-system';

export interface AppData {
  students: Student[];
  reports: LessonReport[];
  curriculum: CurriculumLesson[];
  payments: PaymentRecord[];
  /** Momento (ISO) da última exportação de backup; `null` se nunca houve. */
  lastBackupAt: string | null;
}

export function createInitialData(): AppData {
  return {
    students: [],
    reports: [],
    curriculum: [],
    payments: [],
    lastBackupAt: null,
  };
}

function listOf<Item extends { id: string }>(
  value: unknown,
  isItem: (item: unknown) => item is Item,
): value is Item[] {
  return Array.isArray(value) && value.every(isItem) && hasUniqueIds(value);
}

/**
 * Valida forma, IDs únicos e referências: relatórios e pagamentos apontam
 * para alunos existentes, lições citadas existem no catálogo e há no máximo
 * um pagamento por aluno e mês.
 */
export function isAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;
  if (
    !listOf(value.students, isStudent) ||
    !listOf(value.reports, isLessonReport) ||
    !listOf(value.curriculum, isCurriculumLesson) ||
    !listOf(value.payments, isPaymentRecord) ||
    !(value.lastBackupAt === null || isIsoDateTime(value.lastBackupAt))
  )
    return false;
  const students = new Set(value.students.map((student) => student.id));
  const lessons = new Set(value.curriculum.map((lesson) => lesson.id));
  const months = new Set(
    value.payments.map((payment) => `${payment.studentId}|${payment.month}`),
  );
  return (
    months.size === value.payments.length &&
    value.payments.every((payment) => students.has(payment.studentId)) &&
    value.reports.every(
      (report) =>
        students.has(report.studentId) &&
        report.curriculumIds.every((id) => lessons.has(id)),
    )
  );
}

export const appStateSchema: StateSchema<AppData> = {
  version: APP_STATE_VERSION,
  // Nenhuma versão anterior publicada.
  migrate: () => undefined,
  isValid: isAppData,
};
