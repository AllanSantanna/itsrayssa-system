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
 * Materiais que aparecem para o aluno: os escolhidos para ele e, para não
 * esconder o que já foi registrado, os das lições indicadas em `keep`.
 */
export function groupsForStudent(
  groups: readonly { material: string; lessons: CurriculumLesson[] }[],
  student: Student,
  keep: readonly string[] = [],
): { material: string; lessons: CurriculumLesson[] }[] {
  return groups.filter(
    (group) =>
      student.materials.includes(group.material) ||
      group.lessons.some((lesson) => keep.includes(lesson.id)),
  );
}

/** Materiais das lições indicadas, sem repetir. */
export function materialsOf(
  lessons: readonly CurriculumLesson[],
  lessonIds: readonly string[],
): string[] {
  return [
    ...new Set(
      lessons
        .filter((lesson) => lessonIds.includes(lesson.id))
        .map((lesson) => lesson.material),
    ),
  ];
}
