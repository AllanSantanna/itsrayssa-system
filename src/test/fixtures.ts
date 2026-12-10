/** Dados fictícios para testes. Nunca use dados de alunos reais. */
import type { LessonReport } from '../modules/lessons/model';
import type { School } from '../modules/schools/model';
import type { Student } from '../modules/students/model';

export function makeStudent(overrides: Partial<Student> = {}): Student {
  return {
    id: 'aluno-1',
    name: 'Aluna Exemplo',
    phone: '(11) 90000-0000',
    email: 'aluna@exemplo.test',
    birthday: '2000-12-20',
    contractStart: '2026-09-01',
    contractMonths: 6,
    paymentDay: 10,
    monthlyFeeCents: 40000,
    needsInvoice: false,
    notebookUrl: 'https://caderno.exemplo.test/aluna',
    notes: '',
    hasContract: true,
    chargesMonthly: false,
    billingStart: '2026-09-01',
    lessonIds: [],
    status: 'active',
    renewal: null,
    createdAt: '2026-09-01T12:00:00.000Z',
    ...overrides,
  };
}

export function makeReport(
  overrides: Partial<LessonReport> = {},
): LessonReport {
  return {
    id: 'aula-1',
    studentId: 'aluno-1',
    date: '2026-12-01',
    type: 'regular',
    topics: 'Present perfect',
    performance: '4',
    portugueseUse: 'little',
    homeworkAssigned: 'Exercícios 1 a 5',
    homeworkStatus: 'done',
    notebookUrl: '',
    notes: '',
    curriculumIds: [],
    createdAt: '2026-12-01T15:00:00.000Z',
    ...overrides,
  };
}

export function makeSchool(overrides: Partial<School> = {}): School {
  return {
    id: 'escola-1',
    name: 'Escola Exemplo',
    contactName: 'Contato Exemplo',
    phone: '(11) 93000-0000',
    email: 'financeiro@escola.exemplo.test',
    cnpj: '',
    address: '',
    startDate: '2026-10-01',
    monthlyFeeCents: 120000,
    paymentDay: 5,
    needsInvoice: true,
    notes: '',
    status: 'active',
    createdAt: '2026-10-01T12:00:00.000Z',
    ...overrides,
  };
}
