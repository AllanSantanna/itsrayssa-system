import { useState } from 'react';
import type { AppData } from '../../app/appState';
import type { Commit } from '../../app/useAppState';
import { chargesOfStudent, isOpen } from '../billing/model';
import { lessonsDone } from '../curriculum/model';
import { isTaught, reportsOf } from '../lessons/model';
import { ButtonLink } from '../../shared/components/ButtonLink';
import { Notice } from '../../shared/components/Notice';
import { StatCard } from '../../shared/components/StatCard';
import {
  formatDate,
  formatDayMonth,
  nextBirthday,
  todayIso,
} from '../../shared/dates/civilDate';
import { useAmounts } from '../../shared/money/useAmounts';
import { formatPhone } from '../../shared/phone/phone';
import { contractEnd, contractState, whatsappUrl, type Student } from './model';
import { monthsLabel } from './presentation';
import { RenewalActions } from './RenewalActions';

/** Aba Resumo: indicadores, contato, contrato e observações. */
export function StudentSummary({
  data,
  commit,
  student,
}: {
  data: AppData;
  commit: Commit;
  student: Student;
}) {
  const { formatCents } = useAmounts();
  const [renewalMessage, setRenewalMessage] = useState<string | null>(null);
  const today = todayIso();
  const contract = contractState(student, today);
  const askRenewal =
    student.status === 'active' &&
    (contract.kind === 'ending' || contract.kind === 'ended');
  const reports = reportsOf(data.reports, student.id);
  const taught = reports.filter(isTaught);
  const open = chargesOfStudent(student, data, today).filter(isOpen);
  const whatsapp = whatsappUrl(student.phone);
  const birthday = student.birthday
    ? nextBirthday(student.birthday, today)
    : null;

  return (
    <div className="stack">
      <dl className="stat-grid">
        <StatCard
          label="Aulas dadas"
          value={String(taught.length)}
          icon="calendar"
          tone="primary"
        />
        <StatCard
          label="Lições feitas"
          value={String(lessonsDone(data.reports, student.id).size)}
          icon="book"
          tone="accent"
        />
        <StatCard
          label="Última aula"
          value={taught[0] ? formatDate(taught[0].date) : 'Nenhuma'}
          icon="clock"
          tone="neutral"
        />
        <StatCard
          label="Mensalidades em aberto"
          value={String(open.length)}
          icon="wallet"
          tone={
            open.some((charge) => charge.status === 'late')
              ? 'error'
              : open.length > 0
                ? 'warning'
                : 'success'
          }
        />
      </dl>
      <div className="grid-2">
        <section className="card" aria-labelledby="summary-contact">
          <h2 id="summary-contact">Contato</h2>
          <dl className="details">
            <div>
              <dt>Telefone</dt>
              <dd>
                {student.phone ? formatPhone(student.phone) : 'Não informado'}
              </dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{student.email || 'Não informado'}</dd>
            </div>
            <div>
              <dt>Aniversário</dt>
              <dd>
                {student.birthday && birthday
                  ? `${formatDayMonth(student.birthday)} (${
                      birthday.daysUntil === 0
                        ? `faz ${birthday.age} anos hoje`
                        : `faz ${birthday.age} anos em ${birthday.daysUntil} ${birthday.daysUntil === 1 ? 'dia' : 'dias'}`
                    })`
                  : 'Não informado'}
              </dd>
            </div>
          </dl>
          {(whatsapp || student.phone || student.email) && (
            <div className="card__actions">
              {whatsapp && (
                <ButtonLink
                  href={whatsapp}
                  icon="message"
                  label={`WhatsApp de ${student.name}`}
                >
                  WhatsApp
                </ButtonLink>
              )}
              {student.phone && (
                <ButtonLink
                  href={`tel:${student.phone.replace(/[^\d+]/g, '')}`}
                  icon="phone"
                  label={`Ligar para ${student.name}`}
                >
                  Ligar
                </ButtonLink>
              )}
              {student.email && (
                <ButtonLink
                  href={`mailto:${student.email}`}
                  icon="mail"
                  label={`Enviar e-mail para ${student.name}`}
                >
                  E-mail
                </ButtonLink>
              )}
            </div>
          )}
        </section>
        <section className="card" aria-labelledby="summary-contract">
          <h2 id="summary-contract">Contrato e pagamento</h2>
          {student.hasContract || student.chargesMonthly ? (
            <dl className="details">
              {student.hasContract ? (
                <div>
                  <dt>Período</dt>
                  <dd>
                    {formatDate(student.contractStart)} a{' '}
                    {formatDate(contractEnd(student))} (
                    {monthsLabel(student.contractMonths)})
                  </dd>
                </div>
              ) : (
                <div>
                  <dt>Mensalidades</dt>
                  <dd>
                    Sem contrato, desde {formatDate(student.billingStart)}, sem
                    data de fim
                  </dd>
                </div>
              )}
              <div>
                <dt>Mensalidade</dt>
                <dd>{formatCents(student.monthlyFeeCents)}</dd>
              </div>
              <div>
                <dt>Vencimento</dt>
                <dd>Todo dia {student.paymentDay}</dd>
              </div>
              <div>
                <dt>Nota fiscal</dt>
                <dd>
                  {student.needsInvoice ? 'Precisa de NF' : 'Não precisa'}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-muted">
              Aluno sem contrato e sem mensalidade. Para cobrar todo mês, edite
              o aluno e marque “Gera mensalidade”.
            </p>
          )}
          {renewalMessage && (
            <Notice tone="success" live>
              {renewalMessage}
            </Notice>
          )}
          {askRenewal && (
            <div className="card__actions">
              <RenewalActions
                student={student}
                commit={commit}
                onDone={setRenewalMessage}
              />
            </div>
          )}
        </section>
        <section className="card" aria-labelledby="summary-notebook">
          <h2 id="summary-notebook">Caderno online</h2>
          {student.notebookUrl ? (
            <div className="card__actions">
              <ButtonLink
                href={student.notebookUrl}
                icon="external"
                label={`Abrir caderno online de ${student.name}`}
              >
                Abrir caderno
              </ButtonLink>
            </div>
          ) : (
            <p className="text-muted">
              Nenhum link cadastrado. Adicione em Editar.
            </p>
          )}
        </section>
        <section className="card" aria-labelledby="summary-notes">
          <h2 id="summary-notes">Observações</h2>
          <p className={student.notes ? 'pre-line' : 'text-muted'}>
            {student.notes || 'Nenhuma observação.'}
          </p>
        </section>
      </div>
    </div>
  );
}
