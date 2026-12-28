import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { useNavigation } from '../../app/navigationContext';
import { SeasonOrnament } from '../../app/seasons/SeasonArt';
import type { Commit } from '../../app/useAppState';
import { ChargeList } from '../billing/ChargeList';
import { SchoolChargeList, SchoolReceiptList } from '../billing/SchoolIncome';
import {
  addTotals,
  openSchoolCharges,
  schoolChargesForMonth,
  schoolInvoicesToIssue,
  schoolMonthTotals,
} from '../billing/schools';
import {
  chargesForMonth,
  invoicesToIssue,
  monthTotals,
  openCharges,
} from '../billing/model';
import { isTaught, lessonTypeLabels } from '../lessons/model';
import { lessonTypeTones } from '../lessons/presentation';
import { useBackupExport } from '../settings/useBackupExport';
import { contractState, initials, upcomingBirthdays } from '../students/model';
import { contractBadge } from '../students/presentation';
import { RenewalActions } from '../students/RenewalActions';
import { ActionButton } from '../../shared/components/ActionButton';
import { Avatar } from '../../shared/components/Avatar';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { Notice } from '../../shared/components/Notice';
import { PAGE_TITLE_ID } from '../../shared/components/PageHeader';
import { StatCard } from '../../shared/components/StatCard';
import {
  formatDate,
  formatDayMonth,
  monthOf,
  todayIso,
} from '../../shared/dates/civilDate';
import { formatDateTime } from '../../shared/dates/dateTime';
import { AmountsToggle } from '../../shared/money/AmountsToggle';
import { useAmounts } from '../../shared/money/useAmounts';
import { backupAge, BACKUP_REMINDER_DAYS } from './backupAge';

/** Quantas linhas cada quadro do Início mostra antes do link "Ver tudo". */
const PREVIEW = 5;

function greeting(now: Date): string {
  const hour = now.getHours();
  if (hour < 12) return 'Bom dia';
  if (hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

/** Início: o dia de hoje, os números do mês e tudo o que pede ação. */
export function DashboardPage({
  data,
  commit,
}: {
  data: AppData;
  commit: Commit;
}) {
  const { navigate } = useNavigation();
  const { formatCents } = useAmounts();
  const backup = useBackupExport(commit);
  const [renewalMessage, setRenewalMessage] = useState<string | null>(null);
  const now = new Date();
  const today = todayIso(now);
  const month = monthOf(today);
  const active = data.students.filter((student) => student.status === 'active');
  const totals = addTotals(
    monthTotals(chargesForMonth(data.students, data, month, today)),
    schoolMonthTotals(
      schoolChargesForMonth(data.schools, data.schoolPayments, month, today),
    ),
  );
  const open = openCharges(data.students, data, today);
  const openSchools = openSchoolCharges(
    data.schools,
    data.schoolPayments,
    today,
  );
  const invoices = invoicesToIssue(data.students, data.payments);
  const schoolInvoices = schoolInvoicesToIssue(
    data.schools,
    data.schoolPayments,
  );
  const birthdays = upcomingBirthdays(data.students, today, 30);
  const contracts = active
    .flatMap((student) => {
      const state = contractState(student, today);
      return state.kind === 'ending' || state.kind === 'ended'
        ? [{ student, state }]
        : [];
    })
    .sort((a, b) => a.state.end.localeCompare(b.state.end));
  const lessonsThisMonth = data.reports.filter(
    (report) => isTaught(report) && monthOf(report.date) === month,
  ).length;
  const recent = [...data.reports]
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    )
    .slice(0, PREVIEW);
  const names = new Map(data.students.map((student) => [student.id, student]));
  const pending =
    open.length +
    openSchools.length +
    invoices.length +
    schoolInvoices.length +
    contracts.length;
  const age = backupAge(data.lastBackupAt, now);
  const backupLate = age === null || age >= BACKUP_REMINDER_DAYS;

  return (
    <div className="stack">
      <section className="hero" aria-labelledby={PAGE_TITLE_ID}>
        <SeasonOrnament />
        <p className="hero__date">
          {new Intl.DateTimeFormat('pt-BR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          }).format(now)}
        </p>
        <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
          {greeting(now)}!
        </h1>
        <p>
          {data.students.length === 0
            ? 'Vamos começar cadastrando seus alunos.'
            : pending === 0
              ? 'Tudo em dia por aqui.'
              : `Você tem ${pending} ${pending === 1 ? 'pendência' : 'pendências'} para olhar.`}
        </p>
        {data.students.length > 0 && (
          <div className="hero__actions">
            <Button
              icon="file"
              onClick={() => navigate({ name: 'report-new', studentId: null })}
            >
              Registrar aula
            </Button>
            <Button
              icon="plus"
              onClick={() => navigate({ name: 'student-new' })}
            >
              Novo aluno
            </Button>
          </div>
        )}
      </section>

      {data.students.length > 0 && backupLate && (
        <Notice tone="warning">
          <span>
            {data.lastBackupAt === null
              ? 'Nenhum backup feito ainda. Os dados ficam só neste aparelho: faça o primeiro backup.'
              : `Último backup há ${age} dias (${formatDateTime(data.lastBackupAt)}). Faça um novo backup.`}
          </span>
          <span>
            <Button
              icon="download"
              disabled={backup.busy}
              onClick={() => void backup.exportBackup()}
            >
              Fazer backup
            </Button>
          </span>
        </Notice>
      )}
      {backup.message && (
        <Notice tone={backup.message.tone} live>
          {backup.message.text}
        </Notice>
      )}

      {data.students.length === 0 ? (
        <section className="card">
          <EmptyState
            icon="users"
            title="Nenhum aluno cadastrado"
            action={
              <ActionButton
                icon="plus"
                onClick={() => navigate({ name: 'student-new' })}
              >
                Cadastrar aluno
              </ActionButton>
            }
          >
            Com os alunos cadastrados, o Início mostra mensalidades em aberto,
            aniversários, contratos terminando e notas fiscais a emitir.
          </EmptyState>
        </section>
      ) : (
        <>
          <div className="card__header">
            <h2>Resumo do mês</h2>
            <AmountsToggle />
          </div>
          <dl className="stat-grid">
            <StatCard
              label="Alunos ativos"
              value={String(active.length)}
              icon="users"
              tone="primary"
            />
            <StatCard
              label="Aulas no mês"
              value={String(lessonsThisMonth)}
              icon="calendar"
              tone="accent"
            />
            <StatCard
              label="Recebido no mês"
              value={formatCents(totals.receivedCents)}
              icon="check"
              tone="success"
            />
            <StatCard
              label="A receber no mês"
              value={formatCents(totals.openCents)}
              icon="clock"
              tone={totals.lateCount > 0 ? 'error' : 'warning'}
            />
          </dl>

          <div className="grid-2">
            <section className="card" aria-labelledby="home-open">
              <div className="card__header">
                <h2 id="home-open">Mensalidades em aberto</h2>
                <AppLink
                  to={{ name: 'billing', month: null }}
                  className="button button--text"
                >
                  Financeiro
                </AppLink>
              </div>
              {open.length === 0 ? (
                <p className="text-muted">Nenhuma mensalidade em aberto.</p>
              ) : (
                <ChargeList
                  charges={open.slice(0, PREVIEW)}
                  commit={commit}
                  show="both"
                />
              )}
              {openSchools.length > 0 && (
                <>
                  <h3 className="card__subtitle">Escolas em aberto</h3>
                  <SchoolChargeList
                    charges={openSchools.slice(0, PREVIEW)}
                    schools={data.schools}
                    commit={commit}
                    show="both"
                  />
                </>
              )}
            </section>

            <section className="card" aria-labelledby="home-birthdays">
              <div className="card__header">
                <h2 id="home-birthdays">
                  <Icon name="cake" /> Aniversários nos próximos 30 dias
                </h2>
              </div>
              {birthdays.length === 0 ? (
                <p className="text-muted">Nenhum aniversário por perto.</p>
              ) : (
                <ul className="list">
                  {birthdays.map(({ student, date, daysUntil, age }) => (
                    <li key={student.id} className="list-row">
                      <Avatar
                        name={student.name}
                        initials={initials(student.name)}
                      />
                      <span className="list-row__main">
                        <AppLink
                          className="list-row__title"
                          to={{
                            name: 'student',
                            id: student.id,
                            tab: 'resumo',
                          }}
                        >
                          {student.name}
                        </AppLink>
                        <span className="list-row__meta">
                          {formatDayMonth(date)}, faz {age} anos
                        </span>
                      </span>
                      <Badge tone={daysUntil === 0 ? 'accent' : 'neutral'}>
                        {daysUntil === 0
                          ? 'Hoje'
                          : daysUntil === 1
                            ? 'Amanhã'
                            : `Em ${daysUntil} dias`}
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card" aria-labelledby="home-contracts">
              <div className="card__header">
                <h2 id="home-contracts">Contratos para renovar</h2>
              </div>
              {renewalMessage && (
                <Notice tone="success" live>
                  {renewalMessage}
                </Notice>
              )}
              {contracts.length === 0 ? (
                <p className="text-muted">
                  Nenhum contrato terminando nos próximos 30 dias.
                </p>
              ) : (
                <ul className="list">
                  {contracts.map(({ student, state }) => {
                    const badge = contractBadge(state);
                    return (
                      <li key={student.id} className="list-row list-row--wrap">
                        <Avatar
                          name={student.name}
                          initials={initials(student.name)}
                        />
                        <span className="list-row__main">
                          <AppLink
                            className="list-row__title"
                            to={{
                              name: 'student',
                              id: student.id,
                              tab: 'resumo',
                            }}
                          >
                            {student.name}
                          </AppLink>
                          <span className="list-row__meta">
                            {state.kind === 'ended'
                              ? 'Terminou em'
                              : 'Termina em'}{' '}
                            {formatDate(state.end)}
                          </span>
                        </span>
                        <span className="list-row__side">
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                          <RenewalActions
                            student={student}
                            commit={commit}
                            onDone={setRenewalMessage}
                          />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="card" aria-labelledby="home-invoices">
              <div className="card__header">
                <h2 id="home-invoices">Notas fiscais a emitir</h2>
              </div>
              {invoices.length + schoolInvoices.length === 0 ? (
                <p className="text-muted">Nenhuma nota pendente.</p>
              ) : (
                <>
                  {invoices.length > 0 && (
                    <ChargeList
                      charges={invoices.slice(0, PREVIEW)}
                      commit={commit}
                      show="both"
                    />
                  )}
                  {schoolInvoices.length > 0 && (
                    <SchoolReceiptList
                      receipts={schoolInvoices.slice(0, PREVIEW)}
                      schools={data.schools}
                      commit={commit}
                      show="both"
                    />
                  )}
                </>
              )}
            </section>
          </div>

          <section className="card" aria-labelledby="home-recent">
            <div className="card__header">
              <h2 id="home-recent">Últimas aulas</h2>
            </div>
            {recent.length === 0 ? (
              <p className="text-muted">
                Nenhuma aula registrada. Use “Registrar aula” depois de cada
                aula.
              </p>
            ) : (
              <ul className="list">
                {recent.map((report) => {
                  const student = names.get(report.studentId);
                  if (!student) return null;
                  return (
                    <li key={report.id} className="list-row list-row--wrap">
                      <Avatar
                        name={student.name}
                        initials={initials(student.name)}
                      />
                      <span className="list-row__main">
                        <AppLink
                          className="list-row__title"
                          to={{
                            name: 'report-edit',
                            studentId: student.id,
                            reportId: report.id,
                          }}
                        >
                          {student.name}
                        </AppLink>
                        <span className="list-row__meta">
                          {formatDate(report.date)}
                          {report.topics &&
                            ` · ${report.topics.split('\n')[0]}`}
                        </span>
                      </span>
                      <span className="list-row__side">
                        <Badge tone={lessonTypeTones[report.type]}>
                          {lessonTypeLabels[report.type]}
                        </Badge>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
