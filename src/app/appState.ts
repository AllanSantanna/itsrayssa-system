import {
  isPaymentRecord,
  isVacationMonth,
  type PaymentRecord,
  type VacationMonth,
} from '../modules/billing/model';
import {
  isSchoolPayment,
  type SchoolPayment,
} from '../modules/billing/schools';
import {
  hasNoOverlap,
  isTimeOff,
  type TimeOff,
} from '../modules/billing/timeOff';
import { isSchool, type School } from '../modules/schools/model';
import {
  isCurriculumLesson,
  type CurriculumLesson,
} from '../modules/curriculum/model';
import { isLessonReport, type LessonReport } from '../modules/lessons/model';
import { isStudent, type Student } from '../modules/students/model';
import { isIsoDateTime, monthOf, todayIso } from '../shared/dates/civilDate';
import type { StateSchema } from '../shared/storage/stateRepository';
import { hasUniqueIds, isRecord } from '../shared/validation';

/**
 * Estado canônico do sistema, gravado só neste aparelho.
 *
 * Enquanto o sistema não for publicado, o formato pode mudar sem migração;
 * depois da primeira publicação, toda mudança aumenta APP_STATE_VERSION e
 * ganha migração testada (docs/architecture/persistence.md).
 */
export const APP_STATE_VERSION = 11;
export const DATABASE_NAME = 'itsrayssa-system';

export interface AppData {
  students: Student[];
  reports: LessonReport[];
  curriculum: CurriculumLesson[];
  payments: PaymentRecord[];
  /** Meses de férias: o aluno não paga a mensalidade desse mês. */
  vacations: VacationMonth[];
  /** Escolas de inglês que pagam a professora. */
  schools: School[];
  /** Valores recebidos das escolas. */
  schoolPayments: SchoolPayment[];
  /** Férias da professora (períodos); só marcam o calendário. */
  timeOff: TimeOff[];
  /** Momento (ISO) da última exportação de backup; `null` se nunca houve. */
  lastBackupAt: string | null;
}

export function createInitialData(): AppData {
  return {
    students: [],
    reports: [],
    curriculum: [],
    payments: [],
    vacations: [],
    schools: [],
    schoolPayments: [],
    timeOff: [],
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
 * Valida forma, IDs únicos e referências: relatórios, pagamentos e férias
 * apontam para alunos existentes, recebimentos para escolas existentes, lições citadas existem no catálogo e há no máximo
 * um pagamento por aluno e mês; períodos de férias da professora não se
 * sobrepõem.
 */
export function isAppData(value: unknown): value is AppData {
  if (!isRecord(value)) return false;
  if (
    !listOf(value.students, isStudent) ||
    !listOf(value.reports, isLessonReport) ||
    !listOf(value.curriculum, isCurriculumLesson) ||
    !listOf(value.payments, isPaymentRecord) ||
    !listOf(value.vacations, isVacationMonth) ||
    !listOf(value.schools, isSchool) ||
    !listOf(value.schoolPayments, isSchoolPayment) ||
    !listOf(value.timeOff, isTimeOff) ||
    !(value.lastBackupAt === null || isIsoDateTime(value.lastBackupAt))
  )
    return false;
  const students = new Set(value.students.map((student) => student.id));
  /** Dono de cada lição; aula só cita lições do próprio aluno. */
  const lessonOwner = new Map(
    value.curriculum.map((lesson) => [lesson.id, lesson.studentId]),
  );
  const schools = new Set(value.schools.map((school) => school.id));
  const months = new Set(
    value.payments.map((payment) => `${payment.studentId}|${payment.month}`),
  );
  const vacationMonths = new Set(
    value.vacations.map(
      (vacation) => `${vacation.studentId}|${vacation.month}`,
    ),
  );
  return (
    months.size === value.payments.length &&
    value.payments.every((payment) => students.has(payment.studentId)) &&
    value.schoolPayments.every((payment) => schools.has(payment.schoolId)) &&
    hasNoOverlap(value.timeOff) &&
    lessonOwner.size === value.curriculum.length &&
    value.curriculum.every(
      (lesson) => lesson.studentId === null || students.has(lesson.studentId),
    ) &&
    vacationMonths.size === value.vacations.length &&
    value.vacations.every(
      (vacation) =>
        students.has(vacation.studentId) &&
        !months.has(`${vacation.studentId}|${vacation.month}`),
    ) &&
    value.reports.every(
      (report) =>
        students.has(report.studentId) &&
        report.curriculumIds.every(
          (id) => lessonOwner.get(id) === report.studentId,
        ),
    )
  );
}

type Migration = (data: Record<string, unknown>) => Record<string, unknown>;

/** Aplica `change` a cada aluno que for um objeto; o resto fica igual. */
function mapStudents(
  data: Record<string, unknown>,
  change: (student: Record<string, unknown>) => Record<string, unknown>,
): Record<string, unknown> {
  if (!Array.isArray(data.students)) return data;
  return {
    ...data,
    students: data.students.map((student: unknown) =>
      isRecord(student) ? change(student) : student,
    ),
  };
}

/**
 * Passos de migração: a chave é a versão de origem e o passo produz os dados
 * da versão seguinte. Nunca altere um passo já publicado; acrescente outro.
 */
const MIGRATIONS: Readonly<Record<number, Migration>> = {
  // 1.0.x → meses de férias.
  1: (data) => ({ ...data, vacations: [] }),
  // Resposta sobre a renovação do contrato (ainda sem resposta).
  2: (data) => mapStudents(data, (student) => ({ ...student, renewal: null })),
  // Aluno sem contrato: todos os alunos existentes têm contrato.
  3: (data) =>
    mapStudents(data, (student) => ({ ...student, hasContract: true })),
  // Receitas de escolas de inglês.
  4: (data) => ({ ...data, schools: [], schoolPayments: [] }),
  // Materiais por aluno: começam com os materiais das lições que o aluno já
  // fez, para nada sumir da ficha dele.
  5: (data) => {
    const materialOf = new Map<unknown, unknown>(
      (Array.isArray(data.curriculum) ? data.curriculum : [])
        .filter(isRecord)
        .map((lesson) => [lesson.id, lesson.material]),
    );
    const reports = (Array.isArray(data.reports) ? data.reports : []).filter(
      isRecord,
    );
    return mapStudents(data, (student) => {
      const materials = new Set<string>();
      for (const report of reports) {
        if (report.studentId !== student.id || report.type === 'cancelled')
          continue;
        for (const id of Array.isArray(report.curriculumIds)
          ? report.curriculumIds
          : []) {
          const material = materialOf.get(id);
          if (typeof material === 'string' && material) materials.add(material);
        }
      }
      return { ...student, materials: [...materials].sort() };
    });
  },
  // Lição por lição: os materiais marcados viram todas as lições deles.
  6: (data) => {
    const lessons = (
      Array.isArray(data.curriculum) ? data.curriculum : []
    ).filter(isRecord);
    return mapStudents(data, ({ materials, ...student }) => ({
      ...student,
      lessonIds: lessons
        .filter(
          (lesson) =>
            Array.isArray(materials) && materials.includes(lesson.material),
        )
        .map((lesson) => lesson.id),
    }));
  },
  // Aba Escolas: dados da escola, valor e dia de pagamento. Escolas antigas
  // ficam sem valor fixo (sem previsto), começando no primeiro recebimento.
  7: (data) => {
    const payments = (
      Array.isArray(data.schoolPayments) ? data.schoolPayments : []
    ).filter(isRecord);
    const schools = Array.isArray(data.schools) ? data.schools : [];
    return {
      ...data,
      schools: schools.map((school: unknown) => {
        if (!isRecord(school)) return school;
        const first = payments
          .filter((payment) => payment.schoolId === school.id)
          .map((payment) => payment.month)
          .filter((month): month is string => typeof month === 'string')
          .sort()[0];
        return {
          ...school,
          contactName: '',
          phone: '',
          email: '',
          cnpj: '',
          address: '',
          startDate: `${first ?? '2026-01'}-01`,
          monthlyFeeCents: 0,
          paymentDay: 10,
          notes: '',
          status: 'active',
          createdAt: '2026-01-01T00:00:00.000Z',
        };
      }),
    };
  },
  8: (data) => ({ ...data, timeOff: [] }),
  // Aluno sem contrato pode pagar mensalidade (escolha da professora). Os já
  // cadastrados continuam sem mensalidade até ela marcar; o início sugerido é
  // o mês da atualização (sem atrasos de meses em que nada foi cobrado).
  9: (data) => {
    const monthStart = `${monthOf(todayIso())}-01`;
    return mapStudents(data, (student) => ({
      ...student,
      chargesMonthly: false,
      billingStart:
        student.hasContract === false ? monthStart : student.contractStart,
    }));
  },
  // Lições individuais: cada aluno ganha a própria cópia das lições que tinha
  // escolhidas e das que já marcou em aulas, e as aulas passam a citar essas
  // cópias (o progresso continua igual). Lições do antigo catálogo que não
  // estavam com ninguém ficam guardadas sem dono (decisão de 10/12/2026).
  10: (data) => {
    const catalog = (
      Array.isArray(data.curriculum) ? data.curriculum : []
    ).filter(isRecord);
    const reports = Array.isArray(data.reports) ? data.reports : [];
    const students = (Array.isArray(data.students) ? data.students : []).filter(
      isRecord,
    );
    const copyId = (lessonId: unknown, studentId: unknown) =>
      `${String(lessonId)}~${String(studentId)}`;
    const copies: Record<string, unknown>[] = [];
    const used = new Set<unknown>();
    for (const student of students) {
      const ids = new Set<unknown>(
        Array.isArray(student.lessonIds) ? student.lessonIds : [],
      );
      for (const report of reports)
        if (
          isRecord(report) &&
          report.studentId === student.id &&
          Array.isArray(report.curriculumIds)
        )
          for (const id of report.curriculumIds) ids.add(id);
      for (const lesson of catalog)
        if (ids.has(lesson.id)) {
          used.add(lesson.id);
          copies.push({
            ...lesson,
            id: copyId(lesson.id, student.id),
            studentId: student.id,
          });
        }
    }
    return {
      ...mapStudents(data, ({ lessonIds: _lessonIds, ...student }) => student),
      curriculum: [
        ...catalog
          .filter((lesson) => !used.has(lesson.id))
          .map((lesson) => ({ ...lesson, studentId: null })),
        ...copies,
      ],
      reports: reports.map((report: unknown) =>
        isRecord(report) && Array.isArray(report.curriculumIds)
          ? {
              ...report,
              curriculumIds: report.curriculumIds.map((id: unknown) =>
                copyId(id, report.studentId),
              ),
            }
          : report,
      ),
    };
  },
};

/**
 * Converte dados de uma versão anterior para a atual, passo a passo. Retorna
 * `undefined` para versão desconhecida; a validação final fica com
 * `isAppData`.
 */
export function migrateAppData(fromVersion: number, data: unknown): unknown {
  if (!isRecord(data) || fromVersion < 1 || fromVersion >= APP_STATE_VERSION)
    return undefined;
  let current: Record<string, unknown> = data;
  for (let version = fromVersion; version < APP_STATE_VERSION; version++) {
    const step = MIGRATIONS[version];
    if (!step) return undefined;
    current = step(current);
  }
  return current;
}

export const appStateSchema: StateSchema<AppData> = {
  version: APP_STATE_VERSION,
  migrate: migrateAppData,
  isValid: isAppData,
};
