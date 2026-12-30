import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  advanceMonths,
  billingMonths,
  chargesForMonth,
  chargesOfStudent,
  countByFilter,
  filterCharges,
  paymentDays,
  invoicesToIssue,
  monthTotals,
  openCharges,
} from '../modules/billing/model';
import {
  addTotals,
  chargesOfSchool,
  openSchoolCharges,
  receiptsTotal,
  schoolChargesForMonth,
  schoolInvoicesToIssue,
  schoolMonthTotals,
  schoolReceiptsForMonth,
} from '../modules/billing/schools';
import {
  overlappingTimeOff,
  timeOffInMonth,
  timeOffOn,
} from '../modules/billing/timeOff';
import {
  formatCnpj,
  isValidCnpj,
  matchesSchoolSearch,
} from '../modules/schools/model';
import {
  groupByMaterial,
  lessonsDone,
  lessonsOfStudent,
} from '../modules/curriculum/model';
import {
  contractEnd,
  contractState,
  initials,
  renewalOf,
  matchesSearch,
  upcomingBirthdays,
  whatsappUrl,
} from '../modules/students/model';
import { makeReport, makeSchool, makeStudent } from '../test/fixtures';
import {
  APP_STATE_VERSION,
  createInitialData,
  isAppData,
  migrateAppData,
  type AppData,
} from './appState';
import {
  addCurriculumLessons,
  deleteCurriculumLesson,
  deleteSchool,
  deleteSchoolPayment,
  deleteStudent,
  deleteTimeOff,
  saveTimeOff,
  recordAdvancePayment,
  recordPayment,
  renewContract,
  setRenewal,
  setStudentStatus,
  saveReport,
  saveStudent,
  saveSchool,
  saveSchoolPayment,
  setInvoiceIssued,
  setSchoolInvoiceIssued,
  setVacation,
} from './commands';

const today = '2026-12-08';

describe('aluno', () => {
  it('calcula fim e situação do contrato', () => {
    const student = makeStudent({
      contractStart: '2026-09-01',
      contractMonths: 6,
    });
    expect(contractEnd(student)).toBe('2027-02-28');
    expect(contractState(student, today)).toEqual({
      kind: 'active',
      end: '2027-02-28',
      daysLeft: 82,
    });
    expect(contractState(student, '2027-02-10').kind).toBe('ending');
    expect(contractState(student, '2027-03-01')).toMatchObject({
      kind: 'ended',
      daysAgo: 1,
    });
    expect(contractState(student, '2026-08-01').kind).toBe('upcoming');
  });

  it('guarda a resposta de renovação só para o contrato atual', () => {
    let data = saveStudent(createInitialData(), makeStudent());
    data = setRenewal(data, 'aluno-1', 'leave');
    expect(data.students[0]!.renewal).toEqual({
      contractEnd: '2027-02-28',
      choice: 'leave',
    });
    expect(renewalOf(data.students[0]!)).toBe('leave');
    // Contrato alterado: a resposta antiga deixa de valer.
    const changed = { ...data.students[0]!, contractMonths: 12 };
    expect(renewalOf(changed)).toBeNull();
    data = setRenewal(data, 'aluno-1', null);
    expect(renewalOf(data.students[0]!)).toBeNull();
    data = setStudentStatus(data, 'aluno-1', 'inactive');
    expect(data.students[0]!.status).toBe('inactive');
    expect(isAppData(data)).toBe(true);
  });

  it('renova mantendo o início e o histórico de mensalidades', () => {
    let data = saveStudent(createInitialData(), makeStudent());
    data = setRenewal(data, 'aluno-1', 'renew');
    data = renewContract(data, 'aluno-1', 6);
    const student = data.students[0]!;
    expect(student.contractStart).toBe('2026-09-01');
    expect(student.contractMonths).toBe(12);
    expect(contractEnd(student)).toBe('2027-08-31');
    expect(student.renewal).toBeNull();
    // Acima do limite ou inválido: nada muda.
    expect(renewContract(data, 'aluno-1', 60)).toEqual(data);
    expect(renewContract(data, 'aluno-1', 0)).toEqual(data);
  });

  it('aluno sem contrato com mensalidade é cobrado desde o início, sem fim', () => {
    // Início em agosto e contrato antigo guardado que terminaria em outubro:
    // sem contrato, o fim do contrato não vale.
    const student = makeStudent({
      hasContract: false,
      chargesMonthly: true,
      billingStart: '2026-08-15',
      contractStart: '2026-05-01',
      contractMonths: 6,
    });
    expect(billingMonths(student, today)).toEqual([
      '2026-08',
      '2026-09',
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(contractState(student, today)).toEqual({ kind: 'none' });
    const data = saveStudent(createInitialData(), student);
    expect(
      chargesForMonth(data.students, data, '2026-12', today),
    ).toMatchObject([
      { month: '2026-12', dueDate: '2026-12-10', status: 'pending' },
    ]);
    // Inativo: nada novo.
    expect(billingMonths({ ...student, status: 'inactive' }, today)).toEqual(
      [],
    );
    // Início depois de hoje: ainda nada.
    expect(
      billingMonths({ ...student, billingStart: '2027-01-01' }, today),
    ).toEqual([]);
  });

  it('aluno sem contrato não gera mensalidade nem pede renovação', () => {
    const student = makeStudent({ hasContract: false });
    expect(contractState(student, today)).toEqual({ kind: 'none' });
    expect(billingMonths(student, today)).toEqual([]);
    expect(
      renewalOf({
        ...student,
        renewal: { contractEnd: contractEnd(student), choice: 'renew' },
      }),
    ).toBeNull();
    const data = saveStudent(createInitialData(), student);
    expect(chargesForMonth(data.students, data, '2026-12', today)).toEqual([]);
    expect(isAppData(data)).toBe(true);
  });

  it('lista aniversários próximos só de alunos ativos', () => {
    const students = [
      makeStudent({ id: 'a', birthday: '2000-12-20' }),
      makeStudent({ id: 'b', birthday: '1990-12-09' }),
      makeStudent({ id: 'c', birthday: '1990-12-10', status: 'inactive' }),
      makeStudent({ id: 'd', birthday: null }),
      makeStudent({ id: 'e', birthday: '1990-03-01' }),
    ];
    expect(
      upcomingBirthdays(students, today, 30).map((item) => item.student.id),
    ).toEqual(['b', 'a']);
  });

  it('busca sem acento e por telefone', () => {
    const student = makeStudent({
      name: 'Júlia Exemplo',
      phone: '(11) 98765-4321',
    });
    expect(matchesSearch(student, 'julia')).toBe(true);
    expect(matchesSearch(student, '98765')).toBe(true);
    expect(matchesSearch(student, 'pedro')).toBe(false);
  });

  it('gera iniciais e link do WhatsApp', () => {
    expect(initials('ana maria souza')).toBe('AS');
    expect(initials('Bia')).toBe('B');
    expect(whatsappUrl('(11) 98765-4321')).toBe('https://wa.me/5511987654321');
    expect(whatsappUrl('123')).toBeNull();
  });
});

describe('mensalidades', () => {
  const student = makeStudent({
    contractStart: '2026-10-15',
    contractMonths: 12,
    paymentDay: 31,
    monthlyFeeCents: 50000,
  });

  it('cobra do início do contrato até o mês atual', () => {
    expect(billingMonths(student, today)).toEqual([
      '2026-10',
      '2026-11',
      '2026-12',
    ]);
    expect(billingMonths({ ...student, status: 'inactive' }, today)).toEqual(
      [],
    );
  });

  it('para de cobrar quando o contrato termina', () => {
    const short = makeStudent({
      contractStart: '2026-09-01',
      contractMonths: 2,
    });
    expect(billingMonths(short, today)).toEqual(['2026-09', '2026-10']);
  });

  it('classifica pago, pendente e atrasado, ajustando o vencimento ao mês', () => {
    let data: AppData = saveStudent(createInitialData(), student);
    data = recordPayment(data, {
      studentId: student.id,
      month: '2026-10',
      amountCents: 45000,
      paidOn: '2026-10-30',
    });
    const charges = chargesOfStudent(student, data, today);
    expect(
      charges.map((charge) => [charge.month, charge.status, charge.dueDate]),
    ).toEqual([
      ['2026-12', 'pending', '2026-12-31'],
      ['2026-11', 'late', '2026-11-30'],
      ['2026-10', 'paid', '2026-10-31'],
    ]);
    expect(charges[2]!.amountCents).toBe(45000);
    expect(openCharges(data.students, data, today)).toHaveLength(2);
    expect(
      monthTotals(chargesForMonth(data.students, data, '2026-11', today)),
    ).toEqual({
      expectedCents: 50000,
      receivedCents: 0,
      openCents: 50000,
      lateCount: 1,
    });
  });

  it('lista notas fiscais a emitir até serem marcadas', () => {
    const withInvoice = { ...student, needsInvoice: true };
    let data = saveStudent(createInitialData(), withInvoice);
    data = recordPayment(data, {
      studentId: student.id,
      month: '2026-12',
      amountCents: 50000,
      paidOn: '2026-12-05',
    });
    expect(invoicesToIssue(data.students, data.payments)).toHaveLength(1);
    expect(
      chargesForMonth(data.students, data, '2026-12', today)[0]!.invoicePending,
    ).toBe(true);
    data = setInvoiceIssued(data, data.payments[0]!.id, true);
    expect(invoicesToIssue(data.students, data.payments)).toHaveLength(0);
  });

  it('filtra, busca e ordena mensalidades', () => {
    const bea = makeStudent({
      id: 'bea',
      name: 'Bea Exemplo',
      contractStart: '2026-12-01',
      paymentDay: 5,
    });
    const ana = makeStudent({
      id: 'ana',
      name: 'Ana Exemplo',
      contractStart: '2026-12-01',
      paymentDay: 20,
      needsInvoice: true,
    });
    let data = saveStudent(saveStudent(createInitialData(), bea), ana);
    data = recordPayment(data, {
      studentId: 'ana',
      month: '2026-12',
      amountCents: 1,
      paidOn: '2026-12-01',
    });
    const charges = chargesForMonth(data.students, data, '2026-12', today);
    const ids = (items: readonly { student: { id: string } }[]) =>
      items.map((item) => item.student.id);
    expect(countByFilter(charges)).toEqual({
      all: 2,
      open: 1,
      late: 1,
      paid: 1,
      invoice: 1,
    });
    expect(ids(filterCharges(charges, 'all', '', 'due'))).toEqual([
      'bea',
      'ana',
    ]);
    expect(ids(filterCharges(charges, 'all', '', 'name'))).toEqual([
      'ana',
      'bea',
    ]);
    expect(ids(filterCharges(charges, 'late', '', 'due'))).toEqual(['bea']);
    expect(ids(filterCharges(charges, 'invoice', '', 'due'))).toEqual(['ana']);
    expect(ids(filterCharges(charges, 'all', 'béa', 'due'))).toEqual(['bea']);
  });

  it('agrupa vencimentos por dia com o tom mais urgente', () => {
    const early = makeStudent({
      id: 'a',
      contractStart: '2026-12-01',
      paymentDay: 5,
    });
    const paid = makeStudent({
      id: 'b',
      contractStart: '2026-12-01',
      paymentDay: 5,
    });
    const later = makeStudent({
      id: 'c',
      contractStart: '2026-12-01',
      paymentDay: 20,
    });
    let data = saveStudent(createInitialData(), early);
    data = saveStudent(saveStudent(data, paid), later);
    data = recordPayment(data, {
      studentId: 'b',
      month: '2026-12',
      amountCents: 1,
      paidOn: '2026-12-04',
    });
    const days = paymentDays(
      chargesForMonth(data.students, data, '2026-12', today),
    );
    expect([...days.keys()].sort()).toEqual(['2026-12-05', '2026-12-20']);
    expect(days.get('2026-12-05')).toMatchObject({ tone: 'late' });
    expect(days.get('2026-12-05')!.charges).toHaveLength(2);
    expect(days.get('2026-12-20')).toMatchObject({ tone: 'pending' });
  });

  it('mês de férias não é cobrado nem conta como atraso', () => {
    let data = saveStudent(createInitialData(), student);
    data = setVacation(data, student.id, '2026-11', true);
    const november = chargesForMonth(data.students, data, '2026-11', today);
    expect(november[0]!.status).toBe('vacation');
    expect(monthTotals(november)).toEqual({
      expectedCents: 0,
      receivedCents: 0,
      openCents: 0,
      lateCount: 0,
    });
    expect(
      openCharges(data.students, data, today).map((charge) => charge.month),
    ).toEqual(['2026-10', '2026-12']);
    expect(isAppData(data)).toBe(true);

    // Marcar de novo não duplica; pagar o mês tira as férias.
    data = setVacation(data, student.id, '2026-11', true);
    expect(data.vacations).toHaveLength(1);
    data = recordPayment(data, {
      studentId: student.id,
      month: '2026-11',
      amountCents: 50000,
      paidOn: '2026-11-30',
    });
    expect(data.vacations).toEqual([]);
    // Mês pago não vira férias.
    data = setVacation(data, student.id, '2026-11', true);
    expect(data.vacations).toEqual([]);

    data = setVacation(data, student.id, '2026-10', true);
    data = setVacation(data, student.id, '2026-10', false);
    expect(data.vacations).toEqual([]);
  });

  it('oferece para antecipar só meses futuros, sem pagamento nem férias', () => {
    // Contrato de setembro de 2026 a fevereiro de 2027.
    const own = makeStudent({ contractStart: '2026-09-01', contractMonths: 6 });
    let data = saveStudent(createInitialData(), own);
    expect(advanceMonths(own, data, today)).toEqual(['2027-01', '2027-02']);
    expect(advanceMonths(own, data, '2027-02-10')).toEqual([]);
    expect(advanceMonths({ ...own, status: 'inactive' }, data, today)).toEqual(
      [],
    );
    data = setVacation(data, own.id, '2027-01', true);
    expect(advanceMonths(own, data, today)).toEqual(['2027-02']);

    // Contrato que ainda não começou: a partir do mês de início.
    const upcoming = { ...own, contractStart: '2027-03-01', contractMonths: 2 };
    expect(advanceMonths(upcoming, data, today)).toEqual([
      '2027-03',
      '2027-04',
    ]);

    // Sem contrato: até 12 meses à frente, só se gera mensalidade.
    const loose = { ...own, hasContract: false, billingStart: '2026-10-01' };
    expect(advanceMonths(loose, createInitialData(), today)).toEqual([]);
    const monthly = advanceMonths(
      { ...loose, chargesMonthly: true },
      createInitialData(),
      today,
    );
    expect(monthly).toHaveLength(12);
    expect(monthly[0]).toBe('2027-01');
    expect(monthly.at(-1)).toBe('2027-12');
  });

  it('pagamento antecipado quita cada mês e divide o total sem perder centavos', () => {
    let data = saveStudent(createInitialData(), student);
    data = recordAdvancePayment(data, {
      studentId: student.id,
      months: ['2027-01', '2027-02', '2027-03'],
      totalCents: 100000,
      paidOn: today,
      invoiceIssued: false,
    });
    expect(isAppData(data)).toBe(true);
    expect(
      data.payments.map(({ month, amountCents, paidOn }) => [
        month,
        amountCents,
        paidOn,
      ]),
    ).toEqual([
      ['2027-01', 33334, today],
      ['2027-02', 33333, today],
      ['2027-03', 33333, today],
    ]);
    // Quando o mês chega, já está pago e não vira atraso.
    const january = chargesForMonth(
      data.students,
      data,
      '2027-01',
      '2027-01-31',
    );
    expect(january.map((charge) => charge.status)).toEqual(['paid']);
    expect(
      openCharges(data.students, data, '2027-03-31').map(
        (charge) => charge.month,
      ),
    ).toEqual(['2026-10', '2026-11', '2026-12']);
  });

  it('registrar de novo o mesmo mês substitui, sem duplicar', () => {
    let data = saveStudent(createInitialData(), student);
    const payment = {
      studentId: student.id,
      month: '2026-12',
      paidOn: '2026-12-05',
    };
    data = recordPayment(data, { ...payment, amountCents: 1 });
    data = recordPayment(data, { ...payment, amountCents: 2 });
    expect(data.payments).toHaveLength(1);
    expect(data.payments[0]!.amountCents).toBe(2);
  });
});

describe('escolas de inglês', () => {
  const school = makeSchool();
  const payment = {
    id: 'rec-1',
    schoolId: 'escola-1',
    month: '2026-12',
    amountCents: 120000,
    receivedOn: '2026-12-05',
    description: 'Aulas de novembro',
    invoiceIssued: false,
  };

  it('lista recebimentos do mês e notas a emitir', () => {
    let data = saveSchool(createInitialData(), school);
    data = saveSchoolPayment(data, payment);
    data = saveSchoolPayment(data, {
      ...payment,
      id: 'rec-2',
      month: '2026-11',
      amountCents: 1,
    });
    expect(isAppData(data)).toBe(true);
    const december = schoolReceiptsForMonth(
      data.schools,
      data.schoolPayments,
      '2026-12',
    );
    expect(december.map((receipt) => receipt.payment.id)).toEqual(['rec-1']);
    expect(receiptsTotal(december)).toBe(120000);
    expect(
      schoolInvoicesToIssue(data.schools, data.schoolPayments),
    ).toHaveLength(2);
    data = setSchoolInvoiceIssued(data, 'rec-1', true);
    expect(
      schoolInvoicesToIssue(data.schools, data.schoolPayments).map(
        (receipt) => receipt.payment.id,
      ),
    ).toEqual(['rec-2']);
    data = saveSchool(data, { ...school, needsInvoice: false });
    expect(
      schoolInvoicesToIssue(data.schools, data.schoolPayments),
    ).toHaveLength(0);
    data = deleteSchoolPayment(data, 'rec-2');
    expect(data.schoolPayments).toHaveLength(1);
  });

  it('excluir a escola apaga os recebimentos dela', () => {
    let data = saveSchool(createInitialData(), school);
    data = saveSchoolPayment(data, payment);
    data = deleteSchool(data, 'escola-1');
    expect(data.schools).toEqual([]);
    expect(data.schoolPayments).toEqual([]);
    expect(isAppData(data)).toBe(true);
  });

  it('calcula o pagamento previsto, a situação e os atrasos', () => {
    let data = saveSchool(createInitialData(), school);
    // Outubro e novembro sem recebimento, dezembro vence dia 5 (já passou).
    expect(
      chargesOfSchool(school, data.schoolPayments, today).map((charge) => [
        charge.month,
        charge.status,
      ]),
    ).toEqual([
      ['2026-12', 'late'],
      ['2026-11', 'late'],
      ['2026-10', 'late'],
    ]);
    data = saveSchoolPayment(data, { ...payment, month: '2026-10' });
    data = saveSchoolPayment(data, {
      ...payment,
      id: 'rec-2',
      month: '2026-11',
      amountCents: 60000,
    });
    data = saveSchoolPayment(data, {
      ...payment,
      id: 'rec-3',
      month: '2026-11',
      amountCents: 60000,
    });
    const november = schoolChargesForMonth(
      data.schools,
      data.schoolPayments,
      '2026-11',
      today,
    );
    expect(november).toMatchObject([
      { status: 'paid', receivedCents: 120000, expectedCents: 120000 },
    ]);
    expect(november[0]!.receipts).toHaveLength(2);

    // Dezembro ainda não venceu no dia 3.
    expect(
      schoolChargesForMonth(
        data.schools,
        data.schoolPayments,
        '2026-12',
        '2026-12-03',
      )[0]!.status,
    ).toBe('pending');
    expect(
      openSchoolCharges(data.schools, data.schoolPayments, today).map(
        (charge) => charge.month,
      ),
    ).toEqual(['2026-12']);

    const totals = schoolMonthTotals(
      schoolChargesForMonth(
        data.schools,
        data.schoolPayments,
        '2026-12',
        today,
      ),
    );
    expect(totals).toEqual({
      expectedCents: 120000,
      receivedCents: 0,
      openCents: 120000,
      lateCount: 1,
    });
    expect(addTotals(totals, totals).openCents).toBe(240000);
  });

  it('sem valor combinado ou inativa, a escola não tem previsto nem atraso', () => {
    let data = saveSchool(
      createInitialData(),
      makeSchool({ monthlyFeeCents: 0 }),
    );
    expect(openSchoolCharges(data.schools, data.schoolPayments, today)).toEqual(
      [],
    );
    data = saveSchoolPayment(data, payment);
    expect(
      schoolChargesForMonth(
        data.schools,
        data.schoolPayments,
        '2026-12',
        today,
      ),
    ).toMatchObject([{ status: 'paid', receivedCents: 120000 }]);

    data = saveSchool(data, makeSchool({ status: 'inactive' }));
    expect(openSchoolCharges(data.schools, data.schoolPayments, today)).toEqual(
      [],
    );
    // O que já foi recebido continua aparecendo no mês.
    expect(
      schoolChargesForMonth(
        data.schools,
        data.schoolPayments,
        '2026-12',
        today,
      ),
    ).toHaveLength(1);
  });

  it('formata e confere o CNPJ e busca escolas', () => {
    expect(formatCnpj('11222333000181')).toBe('11.222.333/0001-81');
    expect(formatCnpj('1122')).toBe('11.22');
    expect(isValidCnpj('11.222.333/0001-81')).toBe(true);
    expect(isValidCnpj('11.222.333/0001-82')).toBe(false);
    expect(isValidCnpj('11.111.111/1111-11')).toBe(false);
    expect(isValidCnpj('1122233300018')).toBe(false);
    expect(matchesSchoolSearch(school, 'contato')).toBe(true);
    expect(matchesSchoolSearch(school, '93000')).toBe(true);
    expect(matchesSchoolSearch(school, 'outra')).toBe(false);
  });

  it('recusa escola com dados inválidos', () => {
    const base = createInitialData();
    expect(isAppData({ ...base, schools: [school] })).toBe(true);
    expect(
      isAppData({ ...base, schools: [{ ...school, paymentDay: 32 }] }),
    ).toBe(false);
    expect(
      isAppData({ ...base, schools: [{ ...school, monthlyFeeCents: -1 }] }),
    ).toBe(false);
    expect(
      isAppData({ ...base, schools: [{ ...school, status: 'pausada' }] }),
    ).toBe(false);
  });

  it('recusa recebimento de escola inexistente', () => {
    expect(
      isAppData({ ...createInitialData(), schoolPayments: [payment] }),
    ).toBe(false);
  });
});

describe('férias da professora', () => {
  const period = {
    id: 'f1',
    start: '2026-12-20',
    end: '2027-01-05',
    description: 'Viagem',
  };

  it('acha o período de cada dia e de cada mês', () => {
    let data = saveTimeOff(createInitialData(), period);
    expect(isAppData(data)).toBe(true);
    expect(timeOffOn(data.timeOff, '2026-12-19')).toBeUndefined();
    expect(timeOffOn(data.timeOff, '2026-12-20')).toBe(period);
    expect(timeOffOn(data.timeOff, '2027-01-05')).toBe(period);
    expect(timeOffInMonth(data.timeOff, '2026-12')).toEqual([period]);
    expect(timeOffInMonth(data.timeOff, '2027-01')).toEqual([period]);
    expect(timeOffInMonth(data.timeOff, '2027-02')).toEqual([]);
    expect(
      overlappingTimeOff(data.timeOff, {
        ...period,
        id: 'f2',
        start: '2027-01-05',
        end: '2027-01-06',
      }),
    ).toBe(period);
    // Corrigir o próprio período não conta como sobreposição.
    expect(
      overlappingTimeOff(data.timeOff, { ...period, end: '2027-01-10' }),
    ).toBeUndefined();
    data = saveTimeOff(data, { ...period, end: '2027-01-10' });
    expect(data.timeOff).toHaveLength(1);
    data = deleteTimeOff(data, 'f1');
    expect(data.timeOff).toEqual([]);
  });

  it('recusa período invertido ou sobreposto', () => {
    const base = createInitialData();
    expect(
      isAppData({
        ...base,
        timeOff: [{ ...period, start: '2027-01-06' }],
      }),
    ).toBe(false);
    expect(
      isAppData({
        ...base,
        timeOff: [
          period,
          { ...period, id: 'f2', start: '2027-01-01', end: '2027-01-02' },
        ],
      }),
    ).toBe(false);
    expect(
      isAppData({
        ...base,
        timeOff: [
          period,
          { ...period, id: 'f2', start: '2027-01-06', end: '2027-01-06' },
        ],
      }),
    ).toBe(true);
  });
});

describe('lições do aluno', () => {
  it('cada aluno tem as próprias lições, com ordem própria', () => {
    let data = saveStudent(createInitialData(), makeStudent());
    data = saveStudent(data, makeStudent({ id: 'outro', name: 'Outro Aluno' }));
    data = addCurriculumLessons(data, 'aluno-1', 'Book 1', [
      'Unit 1',
      'Unit 2',
    ]);
    data = addCurriculumLessons(data, 'outro', 'Book 1', ['Unit 5']);
    data = addCurriculumLessons(data, 'aluno-1', 'Book 1', ['Unit 3']);
    expect(isAppData(data)).toBe(true);

    const own = lessonsOfStudent(data.curriculum, 'aluno-1');
    expect(own.map((group) => group.material)).toEqual(['Book 1']);
    expect(
      own[0]!.lessons.map((lesson) => [lesson.title, lesson.order]),
    ).toEqual([
      ['Unit 1', 1],
      ['Unit 2', 2],
      ['Unit 3', 3],
    ]);
    const other = lessonsOfStudent(data.curriculum, 'outro');
    expect(
      other[0]!.lessons.map((lesson) => [lesson.title, lesson.order]),
    ).toEqual([['Unit 5', 1]]);

    // Excluir o aluno leva as lições dele; as do outro ficam.
    data = deleteStudent(data, 'aluno-1');
    expect(data.curriculum.map((lesson) => lesson.studentId)).toEqual([
      'outro',
    ]);
    expect(isAppData(data)).toBe(true);
  });

  it('recusa lição de outro aluno na aula, dono inexistente ou id repetido', () => {
    let base = saveStudent(createInitialData(), makeStudent());
    base = saveStudent(base, makeStudent({ id: 'outro', name: 'Outro Aluno' }));
    base = addCurriculumLessons(base, 'outro', 'Book 1', ['Unit 1']);
    const lesson = base.curriculum[0]!;
    expect(
      isAppData({
        ...base,
        reports: [makeReport({ curriculumIds: [lesson.id] })],
      }),
    ).toBe(false);
    expect(
      isAppData({
        ...base,
        reports: [
          makeReport({ studentId: 'outro', curriculumIds: [lesson.id] }),
        ],
      }),
    ).toBe(true);
    expect(
      isAppData({
        ...base,
        curriculum: [{ ...lesson, studentId: 'nao-existe' }],
      }),
    ).toBe(false);
    expect(isAppData({ ...base, curriculum: [lesson, { ...lesson }] })).toBe(
      false,
    );
    // Lição guardada do antigo catálogo, sem dono.
    expect(
      isAppData({ ...base, curriculum: [{ ...lesson, studentId: null }] }),
    ).toBe(true);
  });
});

describe('lições', () => {
  it('agrupa por material e conta lições feitas, sem cancelamentos', () => {
    let data = saveStudent(createInitialData(), makeStudent());
    data = addCurriculumLessons(data, 'aluno-1', 'Book 2', [
      'Lesson 1',
      'Lesson 2',
    ]);
    data = addCurriculumLessons(data, 'aluno-1', 'Book 1', ['Lesson 1']);
    const groups = groupByMaterial(data.curriculum);
    expect(groups.map((group) => group.material)).toEqual(['Book 1', 'Book 2']);
    expect(groups[1]!.lessons.map((lesson) => lesson.order)).toEqual([1, 2]);

    const [first, second] = groups[1]!.lessons;
    data = saveReport(
      data,
      makeReport({ id: 'r1', curriculumIds: [first!.id], date: '2026-12-01' }),
    );
    data = saveReport(
      data,
      makeReport({
        id: 'r2',
        type: 'cancelled',
        curriculumIds: [second!.id],
      }),
    );
    const done = lessonsDone(data.reports, 'aluno-1');
    expect(done.get(first!.id)).toEqual(['2026-12-01']);
    expect(done.has(second!.id)).toBe(false);

    data = deleteCurriculumLesson(data, first!.id);
    expect(data.reports[0]!.curriculumIds).toEqual([]);
    expect(isAppData(data)).toBe(true);
  });
});

describe('estado', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('migra dados de versões anteriores para a atual', () => {
    // Registro como a versão 1 (1.0.x) gravava: sem férias nem renovação.
    const studentV1: Record<string, unknown> = { ...makeStudent() };
    delete studentV1.renewal;
    delete studentV1.hasContract;
    const v1 = {
      students: [studentV1],
      reports: [],
      curriculum: [],
      payments: [],
      lastBackupAt: null,
    };
    expect(isAppData(v1)).toBe(false);
    const fromV1 = migrateAppData(1, v1);
    expect(isAppData(fromV1)).toBe(true);
    expect(fromV1).toMatchObject({
      vacations: [],
      students: [{ id: 'aluno-1', renewal: null, hasContract: true }],
    });

    const v2 = { ...v1, vacations: [] };
    expect(isAppData(migrateAppData(2, v2))).toBe(true);
    const v3 = { ...v2, students: [{ ...studentV1, renewal: null }] };
    expect(migrateAppData(3, v3)).toMatchObject({
      students: [{ hasContract: true }],
    });
    const v4 = {
      ...v2,
      students: [{ ...studentV1, renewal: null, hasContract: true }],
    };
    expect(migrateAppData(4, v4)).toMatchObject({
      schools: [],
      schoolPayments: [],
    });
    expect(isAppData(migrateAppData(4, v4))).toBe(true);

    // Versão 5: materiais começam com os das lições já feitas pelo aluno.
    const lesson = { id: 'l1', material: 'Book 2', title: 'Unit 1', order: 1 };
    const other = { id: 'l2', material: 'Book 3', title: 'Unit 1', order: 1 };
    const v5 = {
      ...v4,
      schools: [],
      schoolPayments: [],
      curriculum: [lesson, other],
      reports: [
        makeReport({ id: 'r1', curriculumIds: ['l1'] }),
        makeReport({ id: 'r2', type: 'cancelled', curriculumIds: ['l2'] }),
      ],
    };
    const fromV5 = migrateAppData(5, v5);
    expect(isAppData(fromV5)).toBe(true);
    // Desde a versão 11, as lições viram do aluno (ver o teste da versão 10).
    expect(fromV5).toMatchObject({
      curriculum: [{ id: 'l1~aluno-1' }, { id: 'l2~aluno-1' }],
    });
    expect(
      (fromV5 as { students: Record<string, unknown>[] }).students[0],
    ).not.toHaveProperty('materials');

    // Versão 6: materiais marcados viram todas as lições deles.
    const v6 = {
      ...v5,
      students: [
        {
          ...studentV1,
          renewal: null,
          hasContract: true,
          materials: ['Book 3'],
        },
      ],
    };
    expect(isAppData(migrateAppData(6, v6))).toBe(true);
    expect(
      (migrateAppData(6, v6) as { students: Record<string, unknown>[] })
        .students[0],
    ).not.toHaveProperty('lessonIds');

    // Versão 7: escolas ganham contato, valor combinado e situação.
    const v7 = {
      ...(fromV5 as object),
      schools: [{ id: 'e1', name: 'Escola Exemplo', needsInvoice: true }],
      schoolPayments: [
        {
          id: 'p1',
          schoolId: 'e1',
          month: '2026-11',
          amountCents: 1,
          receivedOn: '2026-11-10',
          description: '',
          invoiceIssued: false,
        },
        {
          id: 'p2',
          schoolId: 'e1',
          month: '2026-09',
          amountCents: 1,
          receivedOn: '2026-09-10',
          description: '',
          invoiceIssued: false,
        },
      ],
    };
    const fromV7 = migrateAppData(7, v7);
    expect(isAppData(fromV7)).toBe(true);
    expect(fromV7).toMatchObject({
      schools: [
        {
          id: 'e1',
          contactName: '',
          startDate: '2026-09-01',
          monthlyFeeCents: 0,
          paymentDay: 10,
          status: 'active',
        },
      ],
    });

    // Versão 8: férias da professora começam vazias.
    const v8 = { ...(fromV7 as Record<string, unknown>) };
    delete v8.timeOff;
    expect(isAppData(v8)).toBe(false);
    expect(migrateAppData(8, v8)).toMatchObject({ timeOff: [] });
    expect(isAppData(migrateAppData(8, v8))).toBe(true);

    // Versão 9: aluno sem contrato pode gerar mensalidade. Os já cadastrados
    // continuam sem mensalidade; o início sugerido é o mês da atualização.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 20, 12));
    const withoutFields = (student: Record<string, unknown>) => {
      const copy = { ...student };
      delete copy.chargesMonthly;
      delete copy.billingStart;
      return copy;
    };
    const v9 = {
      ...(migrateAppData(8, v8) as Record<string, unknown>),
      students: [
        withoutFields({ ...makeStudent() }),
        withoutFields({ ...makeStudent({ id: 'sem', hasContract: false }) }),
      ],
    };
    expect(isAppData(v9)).toBe(false);
    const fromV9 = migrateAppData(9, v9);
    expect(isAppData(fromV9)).toBe(true);
    expect(fromV9).toMatchObject({
      students: [
        { id: 'aluno-1', chargesMonthly: false, billingStart: '2026-09-01' },
        { id: 'sem', chargesMonthly: false, billingStart: '2026-12-01' },
      ],
    });

    // Versão 10: cada aluno ganha a cópia das lições que escolheu ou marcou
    // em aulas; as aulas citam as cópias; lição de ninguém fica sem dono.
    const fromV9Data = fromV9 as Record<string, unknown>;
    const catalog = ['l1', 'l2', 'l3'].map((id, index) => ({
      id,
      material: 'Book 1',
      title: `Unit ${index + 1}`,
      order: index + 1,
    }));
    const v10 = {
      ...fromV9Data,
      students: (fromV9Data.students as Record<string, unknown>[]).map(
        (student, index) => ({
          ...student,
          lessonIds: index === 0 ? ['l1'] : [],
        }),
      ),
      curriculum: catalog,
      reports: [
        makeReport({ id: 'r1', studentId: 'sem', curriculumIds: ['l1', 'l2'] }),
      ],
    };
    expect(isAppData(v10)).toBe(false);
    const fromV10 = migrateAppData(10, v10) as {
      students: Record<string, unknown>[];
      curriculum: unknown[];
      reports: { curriculumIds: string[] }[];
    };
    expect(isAppData(fromV10)).toBe(true);
    expect(fromV10.curriculum).toEqual([
      { ...catalog[2], studentId: null },
      { ...catalog[0], id: 'l1~aluno-1', studentId: 'aluno-1' },
      { ...catalog[0], id: 'l1~sem', studentId: 'sem' },
      { ...catalog[1], id: 'l2~sem', studentId: 'sem' },
    ]);
    expect(fromV10.reports[0]!.curriculumIds).toEqual(['l1~sem', 'l2~sem']);
    expect(fromV10.students[0]).not.toHaveProperty('lessonIds');
    expect(fromV10.students[1]).not.toHaveProperty('lessonIds');

    expect(migrateAppData(APP_STATE_VERSION, v1)).toBeUndefined();
    expect(migrateAppData(0, v1)).toBeUndefined();
    expect(migrateAppData(1, 'texto')).toBeUndefined();
  });

  it('recusa férias em mês pago, duplicadas ou de aluno inexistente', () => {
    let base = saveStudent(createInitialData(), makeStudent());
    base = recordPayment(base, {
      studentId: 'aluno-1',
      month: '2026-12',
      amountCents: 1,
      paidOn: today,
    });
    const vacation = { id: 'f1', studentId: 'aluno-1', month: '2026-11' };
    expect(isAppData({ ...base, vacations: [vacation] })).toBe(true);
    expect(
      isAppData({ ...base, vacations: [{ ...vacation, month: '2026-12' }] }),
    ).toBe(false);
    expect(
      isAppData({ ...base, vacations: [vacation, { ...vacation, id: 'f2' }] }),
    ).toBe(false);
    expect(
      isAppData({
        ...base,
        vacations: [{ ...vacation, studentId: 'nao-existe' }],
      }),
    ).toBe(false);
  });

  it('excluir aluno remove relatórios e pagamentos dele', () => {
    let data = saveStudent(createInitialData(), makeStudent());
    data = saveStudent(data, makeStudent({ id: 'outro', name: 'Outro Aluno' }));
    data = saveReport(data, makeReport());
    data = recordPayment(data, {
      studentId: 'aluno-1',
      month: '2026-12',
      amountCents: 1,
      paidOn: today,
    });
    data = setVacation(data, 'aluno-1', '2026-11', true);
    data = deleteStudent(data, 'aluno-1');
    expect(data.students.map((student) => student.id)).toEqual(['outro']);
    expect(data.vacations).toEqual([]);
    expect(data.reports).toEqual([]);
    expect(data.payments).toEqual([]);
    expect(isAppData(data)).toBe(true);
  });

  it('recusa referências quebradas e pagamento duplicado no mês', () => {
    const base = saveStudent(createInitialData(), makeStudent());
    expect(isAppData(base)).toBe(true);
    expect(
      isAppData({
        ...base,
        reports: [makeReport({ studentId: 'nao-existe' })],
      }),
    ).toBe(false);
    expect(
      isAppData({
        ...base,
        reports: [makeReport({ curriculumIds: ['nao-existe'] })],
      }),
    ).toBe(false);
    const payment = {
      studentId: 'aluno-1',
      month: '2026-12',
      amountCents: 1,
      paidOn: today,
      invoiceIssued: false,
    };
    expect(
      isAppData({
        ...base,
        payments: [
          { ...payment, id: 'p1' },
          { ...payment, id: 'p2' },
        ],
      }),
    ).toBe(false);
    expect(
      isAppData({ ...base, students: [makeStudent(), makeStudent()] }),
    ).toBe(false);
  });
});
