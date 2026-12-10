/**
 * Comandos puros sobre o estado: recebem `AppData`, retornam um novo
 * `AppData` e nunca alteram o original. As telas os aplicam com `commit`.
 */
import type { PaymentRecord, VacationMonth } from '../modules/billing/model';
import type { SchoolPayment } from '../modules/billing/schools';
import type { TimeOff } from '../modules/billing/timeOff';
import type { School } from '../modules/schools/model';
import type { CurriculumLesson } from '../modules/curriculum/model';
import { nextOrder } from '../modules/curriculum/model';
import type { LessonReport } from '../modules/lessons/model';
import {
  contractEnd,
  MAX_CONTRACT_MONTHS,
  type RenewalChoice,
  type Student,
  type StudentStatus,
} from '../modules/students/model';
import { newId } from '../shared/validation';
import type { AppData } from './appState';

function upsert<Item extends { id: string }>(items: Item[], item: Item) {
  return items.some((current) => current.id === item.id)
    ? items.map((current) => (current.id === item.id ? item : current))
    : [...items, item];
}

/* ---------- Alunos ---------- */

export function saveStudent(data: AppData, student: Student): AppData {
  return { ...data, students: upsert(data.students, student) };
}

function updateStudent(
  data: AppData,
  studentId: string,
  change: (student: Student) => Student,
): AppData {
  return {
    ...data,
    students: data.students.map((student) =>
      student.id === studentId ? change(student) : student,
    ),
  };
}

export function setStudentStatus(
  data: AppData,
  studentId: string,
  status: StudentStatus,
): AppData {
  return updateStudent(data, studentId, (student) => ({ ...student, status }));
}

/** Guarda (ou apaga, com `null`) a resposta sobre renovar o contrato atual. */
export function setRenewal(
  data: AppData,
  studentId: string,
  choice: RenewalChoice | null,
): AppData {
  return updateStudent(data, studentId, (student) => ({
    ...student,
    renewal:
      choice === null ? null : { contractEnd: contractEnd(student), choice },
  }));
}

/**
 * Renova o contrato por mais `months` meses, mantendo o início (o histórico
 * de mensalidades continua o mesmo). Duração inválida ou acima do limite não
 * muda nada; a tela valida antes.
 */
export function renewContract(
  data: AppData,
  studentId: string,
  months: number,
): AppData {
  return updateStudent(data, studentId, (student) => {
    const total = student.contractMonths + months;
    if (!Number.isInteger(months) || months < 1 || total > MAX_CONTRACT_MONTHS)
      return student;
    return { ...student, contractMonths: total, renewal: null };
  });
}

/** Exclui o aluno e, junto, seus relatórios e pagamentos. */
export function deleteStudent(data: AppData, studentId: string): AppData {
  return {
    ...data,
    students: data.students.filter((student) => student.id !== studentId),
    reports: data.reports.filter((report) => report.studentId !== studentId),
    payments: data.payments.filter(
      (payment) => payment.studentId !== studentId,
    ),
    vacations: data.vacations.filter(
      (vacation) => vacation.studentId !== studentId,
    ),
  };
}

/** Define as lições do catálogo escolhidas para o aluno. */
export function setStudentLessons(
  data: AppData,
  studentId: string,
  lessonIds: readonly string[],
): AppData {
  return updateStudent(data, studentId, (student) => ({
    ...student,
    lessonIds: [...new Set(lessonIds)],
  }));
}

/* ---------- Relatórios de aula ---------- */

/**
 * Grava o relatório. Lições marcadas que ainda não eram do aluno passam a
 * ser (foi a professora quem marcou).
 */
export function saveReport(data: AppData, report: LessonReport): AppData {
  const saved = { ...data, reports: upsert(data.reports, report) };
  const student = data.students.find((item) => item.id === report.studentId);
  const added = report.curriculumIds.filter(
    (id) => !student?.lessonIds.includes(id),
  );
  if (!student || added.length === 0) return saved;
  return setStudentLessons(saved, student.id, [...student.lessonIds, ...added]);
}

export function deleteReport(data: AppData, reportId: string): AppData {
  return {
    ...data,
    reports: data.reports.filter((report) => report.id !== reportId),
  };
}

/* ---------- Catálogo de lições ---------- */

/** Acrescenta várias lições ao fim de um material, na ordem dada. */
export function addCurriculumLessons(
  data: AppData,
  material: string,
  titles: readonly string[],
): AppData {
  const start = nextOrder(data.curriculum, material);
  const added: CurriculumLesson[] = titles.map((title, index) => ({
    id: newId(),
    material,
    title,
    order: start + index,
  }));
  return { ...data, curriculum: [...data.curriculum, ...added] };
}

export function updateCurriculumLesson(
  data: AppData,
  lesson: CurriculumLesson,
): AppData {
  return { ...data, curriculum: upsert(data.curriculum, lesson) };
}

/** Remove a lição do catálogo, das aulas que a citavam e dos alunos. */
export function deleteCurriculumLesson(
  data: AppData,
  lessonId: string,
): AppData {
  return {
    ...data,
    curriculum: data.curriculum.filter((lesson) => lesson.id !== lessonId),
    students: data.students.map((student) =>
      student.lessonIds.includes(lessonId)
        ? {
            ...student,
            lessonIds: student.lessonIds.filter((id) => id !== lessonId),
          }
        : student,
    ),
    reports: data.reports.map((report) =>
      report.curriculumIds.includes(lessonId)
        ? {
            ...report,
            curriculumIds: report.curriculumIds.filter((id) => id !== lessonId),
          }
        : report,
    ),
  };
}

/* ---------- Mensalidades ---------- */

/**
 * Registra o pagamento do mês (substitui um registro anterior do mesmo mês).
 * Um mês pago deixa de ser de férias.
 */
export function recordPayment(
  data: AppData,
  payment: Omit<PaymentRecord, 'id' | 'invoiceIssued'> &
    Partial<Pick<PaymentRecord, 'invoiceIssued'>>,
): AppData {
  const previous = data.payments.find(
    (item) =>
      item.studentId === payment.studentId && item.month === payment.month,
  );
  const record: PaymentRecord = {
    id: previous?.id ?? newId(),
    invoiceIssued: payment.invoiceIssued ?? previous?.invoiceIssued ?? false,
    studentId: payment.studentId,
    month: payment.month,
    amountCents: payment.amountCents,
    paidOn: payment.paidOn,
  };
  return {
    ...data,
    payments: upsert(data.payments, record),
    vacations: withoutVacation(
      data.vacations,
      payment.studentId,
      payment.month,
    ),
  };
}

function withoutVacation(
  vacations: readonly VacationMonth[],
  studentId: string,
  month: string,
): VacationMonth[] {
  return vacations.filter(
    (vacation) => vacation.studentId !== studentId || vacation.month !== month,
  );
}

/**
 * Marca (ou desmarca) o mês como férias: o aluno não paga a mensalidade.
 * Só vale para mês sem pagamento registrado.
 */
export function setVacation(
  data: AppData,
  studentId: string,
  month: string,
  onVacation: boolean,
): AppData {
  const rest = withoutVacation(data.vacations, studentId, month);
  const paid = data.payments.some(
    (payment) => payment.studentId === studentId && payment.month === month,
  );
  if (!onVacation || paid) return { ...data, vacations: rest };
  return { ...data, vacations: [...rest, { id: newId(), studentId, month }] };
}

export function deletePayment(data: AppData, paymentId: string): AppData {
  return {
    ...data,
    payments: data.payments.filter((payment) => payment.id !== paymentId),
  };
}

export function setInvoiceIssued(
  data: AppData,
  paymentId: string,
  issued: boolean,
): AppData {
  return {
    ...data,
    payments: data.payments.map((payment) =>
      payment.id === paymentId
        ? { ...payment, invoiceIssued: issued }
        : payment,
    ),
  };
}

/* ---------- Escolas de inglês ---------- */

export function saveSchool(data: AppData, school: School): AppData {
  return { ...data, schools: upsert(data.schools, school) };
}

/** Exclui a escola e, junto, os valores recebidos dela. */
export function deleteSchool(data: AppData, schoolId: string): AppData {
  return {
    ...data,
    schools: data.schools.filter((school) => school.id !== schoolId),
    schoolPayments: data.schoolPayments.filter(
      (payment) => payment.schoolId !== schoolId,
    ),
  };
}

export function saveSchoolPayment(
  data: AppData,
  payment: SchoolPayment,
): AppData {
  return { ...data, schoolPayments: upsert(data.schoolPayments, payment) };
}

export function deleteSchoolPayment(data: AppData, paymentId: string): AppData {
  return {
    ...data,
    schoolPayments: data.schoolPayments.filter(
      (payment) => payment.id !== paymentId,
    ),
  };
}

export function setSchoolInvoiceIssued(
  data: AppData,
  paymentId: string,
  issued: boolean,
): AppData {
  return {
    ...data,
    schoolPayments: data.schoolPayments.map((payment) =>
      payment.id === paymentId
        ? { ...payment, invoiceIssued: issued }
        : payment,
    ),
  };
}

/* ---------- Férias da professora ---------- */

/** Grava (ou corrige) um período de férias da professora. */
export function saveTimeOff(data: AppData, period: TimeOff): AppData {
  return { ...data, timeOff: upsert(data.timeOff, period) };
}

export function deleteTimeOff(data: AppData, id: string): AppData {
  return {
    ...data,
    timeOff: data.timeOff.filter((period) => period.id !== id),
  };
}
