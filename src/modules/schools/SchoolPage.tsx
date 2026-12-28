import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { useNavigation } from '../../app/navigationContext';
import type { Commit } from '../../app/useAppState';
import { SchoolChargeList, SchoolReceiptList } from '../billing/SchoolIncome';
import { SchoolPaymentDialog } from '../billing/SchoolPaymentDialog';
import { chargesOfSchool, type SchoolReceipt } from '../billing/schools';
import { initials } from '../students/model';
import { ActionButton } from '../../shared/components/ActionButton';
import { Avatar } from '../../shared/components/Avatar';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { ButtonLink } from '../../shared/components/ButtonLink';
import { Icon } from '../../shared/components/Icon';
import { Notice } from '../../shared/components/Notice';
import { PAGE_TITLE_ID } from '../../shared/components/PageHeader';
import { StatCard } from '../../shared/components/StatCard';
import {
  dayInMonth,
  formatDate,
  monthOf,
  todayIso,
} from '../../shared/dates/civilDate';
import { useAmounts } from '../../shared/money/useAmounts';
import { formatPhone, whatsappUrl } from '../../shared/phone/phone';
import type { School } from './model';
import { SchoolNotFound } from './SchoolFormPage';

/** Ficha da escola: contato, pagamento, situação de cada mês e recebimentos. */
export function SchoolPage({
  data,
  commit,
  schoolId,
}: {
  data: AppData;
  commit: Commit;
  schoolId: string;
}) {
  const { formatCents } = useAmounts();
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const school = data.schools.find((item) => item.id === schoolId);
  if (!school) return <SchoolNotFound />;

  const today = todayIso();
  const year = today.slice(0, 4);
  const charges = chargesOfSchool(school, data.schoolPayments, today);
  const open = charges.filter((charge) => charge.status !== 'paid');
  const receipts: SchoolReceipt[] = data.schoolPayments
    .filter((payment) => payment.schoolId === school.id)
    .sort(
      (a, b) =>
        b.month.localeCompare(a.month) ||
        b.receivedOn.localeCompare(a.receivedOn),
    )
    .map((payment) => ({
      school,
      payment,
      invoicePending: school.needsInvoice && !payment.invoiceIssued,
    }));
  const receivedThisYear = receipts
    .filter((receipt) => receipt.payment.month.startsWith(year))
    .reduce((total, receipt) => total + receipt.payment.amountCents, 0);
  const lastReceived = receipts
    .map((receipt) => receipt.payment.receivedOn)
    .sort()
    .at(-1);

  return (
    <>
      <SchoolHeader
        school={school}
        onPay={() => {
          setMessage(null);
          setPaying(true);
        }}
      />
      <div className="stack">
        {message && (
          <Notice tone="success" live>
            {message}
          </Notice>
        )}
        <dl className="stat-grid">
          <StatCard
            label="Valor combinado"
            value={
              school.monthlyFeeCents > 0
                ? formatCents(school.monthlyFeeCents)
                : 'Varia'
            }
            icon="wallet"
            tone="primary"
          />
          <StatCard
            label={`Recebido em ${year}`}
            value={formatCents(receivedThisYear)}
            icon="check"
            tone="success"
          />
          <StatCard
            label="Meses em aberto"
            value={String(open.length)}
            icon="clock"
            tone={
              open.some((charge) => charge.status === 'late')
                ? 'error'
                : open.length > 0
                  ? 'warning'
                  : 'success'
            }
          />
          <StatCard
            label="Último recebimento"
            value={lastReceived ? formatDate(lastReceived) : 'Nenhum'}
            icon="calendar"
            tone="neutral"
          />
        </dl>
        <div className="grid-2">
          <SchoolContact school={school} />
          <section className="card" aria-labelledby="school-payment-info">
            <h2 id="school-payment-info">Pagamento</h2>
            <dl className="details">
              <div>
                <dt>Valor por mês</dt>
                <dd>
                  {school.monthlyFeeCents > 0
                    ? formatCents(school.monthlyFeeCents)
                    : 'Varia todo mês (sem valor previsto)'}
                </dd>
              </div>
              <div>
                <dt>Dia do pagamento</dt>
                <dd>Todo dia {school.paymentDay}</dd>
              </div>
              <div>
                <dt>Início da parceria</dt>
                <dd>{formatDate(school.startDate)}</dd>
              </div>
              <div>
                <dt>Nota fiscal</dt>
                <dd>{school.needsInvoice ? 'Precisa de NF' : 'Não precisa'}</dd>
              </div>
            </dl>
          </section>
          <section className="card" aria-labelledby="school-company-info">
            <h2 id="school-company-info">Dados da empresa</h2>
            <dl className="details">
              <div>
                <dt>CNPJ</dt>
                <dd>{school.cnpj || 'Não informado'}</dd>
              </div>
              <div>
                <dt>Endereço</dt>
                <dd>{school.address || 'Não informado'}</dd>
              </div>
            </dl>
          </section>
          <section className="card" aria-labelledby="school-notes">
            <h2 id="school-notes">Observações</h2>
            <p className={school.notes ? 'pre-line' : 'text-muted'}>
              {school.notes || 'Nenhuma observação.'}
            </p>
          </section>
        </div>
        <section className="card" aria-labelledby="school-months">
          <h2 id="school-months">Pagamentos por mês</h2>
          {charges.length === 0 ? (
            <p className="text-muted">
              {school.status === 'inactive'
                ? 'Escola inativa: nenhum pagamento previsto.'
                : school.monthlyFeeCents === 0
                  ? 'Sem valor combinado, os meses aparecem conforme os recebimentos forem registrados.'
                  : `O primeiro pagamento é esperado em ${formatDate(dayInMonth(monthOf(school.startDate), school.paymentDay))}.`}
            </p>
          ) : (
            <SchoolChargeList
              charges={charges}
              schools={data.schools}
              commit={commit}
              show="month"
            />
          )}
        </section>
        <section className="card" aria-labelledby="school-receipts">
          <h2 id="school-receipts">Valores recebidos</h2>
          {receipts.length === 0 ? (
            <p className="text-muted">Nenhum recebimento registrado.</p>
          ) : (
            <SchoolReceiptList
              receipts={receipts}
              schools={data.schools}
              commit={commit}
              show="month"
            />
          )}
        </section>
      </div>
      {paying && (
        <SchoolPaymentDialog
          payment={null}
          schoolId={school.id}
          schools={data.schools}
          month={open[open.length - 1]?.month ?? monthOf(today)}
          commit={commit}
          onClose={(saved) => {
            setPaying(false);
            if (saved) setMessage(saved);
          }}
        />
      )}
    </>
  );
}

function SchoolHeader({
  school,
  onPay,
}: {
  school: School;
  onPay: () => void;
}) {
  const { navigate } = useNavigation();
  return (
    <header className="page-header">
      <div className="page-header__text">
        <AppLink to={{ name: 'schools' }} className="back-link">
          <Icon name="arrowLeft" size={16} />
          Escolas
        </AppLink>
        <div className="profile">
          <Avatar name={school.name} initials={initials(school.name)} large />
          <div className="profile__main">
            <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
              {school.name}
            </h1>
            <div className="chips">
              {school.status === 'inactive' ? (
                <Badge tone="neutral">Inativa</Badge>
              ) : (
                <Badge tone="success" icon="check">
                  Ativa
                </Badge>
              )}
              {school.needsInvoice && (
                <Badge tone="accent" icon="receipt">
                  Emite NF
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="page-header__actions">
        {school.status === 'active' && (
          <ActionButton icon="plus" onClick={onPay}>
            Registrar recebimento
          </ActionButton>
        )}
        <Button
          icon="edit"
          onClick={() => navigate({ name: 'school-edit', id: school.id })}
        >
          Editar
        </Button>
      </div>
    </header>
  );
}

function SchoolContact({ school }: { school: School }) {
  const whatsapp = whatsappUrl(school.phone);
  const who = school.contactName || school.name;
  return (
    <section className="card" aria-labelledby="school-contact-info">
      <h2 id="school-contact-info">Contato</h2>
      <dl className="details">
        <div>
          <dt>Responsável</dt>
          <dd>{school.contactName || 'Não informado'}</dd>
        </div>
        <div>
          <dt>Telefone</dt>
          <dd>{school.phone ? formatPhone(school.phone) : 'Não informado'}</dd>
        </div>
        <div>
          <dt>E-mail</dt>
          <dd>{school.email || 'Não informado'}</dd>
        </div>
      </dl>
      {(whatsapp || school.phone || school.email) && (
        <div className="card__actions">
          {whatsapp && (
            <ButtonLink
              href={whatsapp}
              icon="message"
              label={`WhatsApp de ${who}`}
            >
              WhatsApp
            </ButtonLink>
          )}
          {school.phone && (
            <ButtonLink
              href={`tel:${school.phone.replace(/[^\d+]/g, '')}`}
              icon="phone"
              label={`Ligar para ${who}`}
            >
              Ligar
            </ButtonLink>
          )}
          {school.email && (
            <ButtonLink
              href={`mailto:${school.email}`}
              icon="mail"
              label={`Enviar e-mail para ${who}`}
            >
              E-mail
            </ButtonLink>
          )}
        </div>
      )}
    </section>
  );
}
