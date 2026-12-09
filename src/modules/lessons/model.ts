import { isIsoDate, isIsoDateTime } from '../../shared/dates/civilDate';
import {
  isNonEmptyString,
  isOneOf,
  isRecord,
  isString,
} from '../../shared/validation';

export const LESSON_TYPES = ['regular', 'makeup', 'cancelled'] as const;
export type LessonType = (typeof LESSON_TYPES)[number];
export const lessonTypeLabels: Record<LessonType, string> = {
  regular: 'Aula normal',
  makeup: 'Reposição',
  cancelled: 'Cancelamento',
};

export const PERFORMANCES = ['1', '2', '3', '4', '5'] as const;
export type Performance = (typeof PERFORMANCES)[number];
export const performanceLabels: Record<Performance, string> = {
  '1': 'Precisa de atenção',
  '2': 'Regular',
  '3': 'Bom',
  '4': 'Muito bom',
  '5': 'Excelente',
};

export const PORTUGUESE_USES = ['none', 'little', 'some', 'a-lot'] as const;
export type PortugueseUse = (typeof PORTUGUESE_USES)[number];
export const portugueseUseLabels: Record<PortugueseUse, string> = {
  none: 'Nenhum',
  little: 'Pouco',
  some: 'Moderado',
  'a-lot': 'Muito',
};

export const HOMEWORK_STATUSES = [
  'done',
  'partial',
  'not-done',
  'none',
] as const;
export type HomeworkStatus = (typeof HOMEWORK_STATUSES)[number];
export const homeworkStatusLabels: Record<HomeworkStatus, string> = {
  done: 'Fez',
  partial: 'Fez em parte',
  'not-done': 'Não fez',
  none: 'Não havia',
};

export interface LessonReport {
  id: string;
  studentId: string;
  date: string;
  type: LessonType;
  /** O que foi visto na aula. */
  topics: string;
  performance: Performance | null;
  /** Quanto português foi usado em aula. */
  portugueseUse: PortugueseUse | null;
  /** Tarefa de casa passada nesta aula. */
  homeworkAssigned: string;
  /** Homework da aula anterior: se o aluno fez. */
  homeworkStatus: HomeworkStatus | null;
  notebookUrl: string;
  notes: string;
  /** Lições do catálogo trabalhadas nesta aula. */
  curriculumIds: string[];
  createdAt: string;
}

export function isLessonReport(value: unknown): value is LessonReport {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.studentId) &&
    isIsoDate(value.date) &&
    isOneOf(value.type, LESSON_TYPES) &&
    isString(value.topics) &&
    (value.performance === null || isOneOf(value.performance, PERFORMANCES)) &&
    (value.portugueseUse === null ||
      isOneOf(value.portugueseUse, PORTUGUESE_USES)) &&
    isString(value.homeworkAssigned) &&
    (value.homeworkStatus === null ||
      isOneOf(value.homeworkStatus, HOMEWORK_STATUSES)) &&
    isString(value.notebookUrl) &&
    isString(value.notes) &&
    Array.isArray(value.curriculumIds) &&
    value.curriculumIds.every(isNonEmptyString) &&
    isIsoDateTime(value.createdAt)
  );
}

/** Relatórios de um aluno, do mais recente ao mais antigo. */
export function reportsOf(
  reports: readonly LessonReport[],
  studentId: string,
): LessonReport[] {
  return reports
    .filter((report) => report.studentId === studentId)
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    );
}

/** Aulas dadas (normais e reposições; cancelamentos não contam). */
export function isTaught(report: LessonReport): boolean {
  return report.type !== 'cancelled';
}
