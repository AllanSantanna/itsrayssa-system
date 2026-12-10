import {
  isNonEmptyString,
  isIntegerBetween,
  isRecord,
} from '../../shared/validation';
import { isTaught, type LessonReport } from '../lessons/model';
import type { Student } from '../students/model';

/** Lição do material usado pela professora (catálogo). */
export interface CurriculumLesson {
  id: string;
  /** Material ou nível (ex.: "Book 1"); agrupa as lições. */
  material: string;
  title: string;
  /** Posição dentro do material. */
  order: number;
}

export function isCurriculumLesson(value: unknown): value is CurriculumLesson {
  if (!isRecord(value)) return false;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.material) &&
    isNonEmptyString(value.title) &&
    isIntegerBetween(value.order, 1, 100_000)
  );
}

/** Lições agrupadas por material, em ordem alfabética de material. */
export function groupByMaterial(
  lessons: readonly CurriculumLesson[],
): { material: string; lessons: CurriculumLesson[] }[] {
  const groups = new Map<string, CurriculumLesson[]>();
  for (const lesson of lessons)
    groups.set(lesson.material, [
      ...(groups.get(lesson.material) ?? []),
      lesson,
    ]);
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'pt-BR', { numeric: true }))
    .map(([material, items]) => ({
      material,
      lessons: items.sort(
        (a, b) =>
          a.order - b.order ||
          a.title.localeCompare(b.title, 'pt-BR', { numeric: true }),
      ),
    }));
}

/**
 * Lições já feitas por um aluno: id da lição → datas (mais antiga primeiro).
 * Aulas canceladas não contam.
 */
export function lessonsDone(
  reports: readonly LessonReport[],
  studentId: string,
): Map<string, string[]> {
  const done = new Map<string, string[]>();
  for (const report of reports) {
    if (report.studentId !== studentId || !isTaught(report)) continue;
    for (const id of report.curriculumIds)
      done.set(id, [...(done.get(id) ?? []), report.date].sort());
  }
  return done;
}

/** Próximo número de ordem para uma nova lição no material. */
export function nextOrder(
  lessons: readonly CurriculumLesson[],
  material: string,
): number {
  return (
    Math.max(
      0,
      ...lessons
        .filter((lesson) => lesson.material === material)
        .map((lesson) => lesson.order),
    ) + 1
  );
}

/**
 * Lições que aparecem para o aluno, agrupadas por material: as escolhidas
 * para ele e, para não esconder o que já foi registrado, as indicadas em
 * `keep`. Materiais sem nenhuma dessas lições ficam de fora.
 */
export function lessonsForStudent(
  groups: readonly { material: string; lessons: CurriculumLesson[] }[],
  student: Student,
  keep: readonly string[] = [],
): { material: string; lessons: CurriculumLesson[] }[] {
  return groups
    .map((group) => ({
      material: group.material,
      lessons: group.lessons.filter(
        (lesson) =>
          student.lessonIds.includes(lesson.id) || keep.includes(lesson.id),
      ),
    }))
    .filter((group) => group.lessons.length > 0);
}
