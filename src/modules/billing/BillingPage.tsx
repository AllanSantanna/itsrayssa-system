import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import type { Commit } from '../../app/useAppState';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { StatCard } from '../../shared/components/StatCard';
import {
  addMonthsToMonth,
  formatMonth,
  monthOf,
  todayIso,
} from '../../shared/dates/civilDate';
import { formatCents } from '../../shared/money/money';
import { ChargeList } from './ChargeList';
import {
  chargesForMonth,
  invoicesToIssue,
  monthTotals,
  openCharges,
} from './model';

/** Financeiro: mensalidades do mês, atrasos anteriores e notas a emitir. */
export function BillingPage({
  data,
  commit,
  month: requested,
}: {
  data: AppData;
  commit: Commit;
  /** `null`: mês atual. */
  month: string | null;
}) {
  const today = todayIso();
  const month = requested ?? monthOf(today);
  const charges = chargesForMonth(data.students, data.payments, month, today);
  const totals = monthTotals(charges);
  const earlier = openCharges(data.students, data.payments, today).filter(
    (charge) => charge.month < month,
  );
  const invoices = invoicesToIssue(data.students, data.payments);
  const previous = addMonthsToMonth(month, -1);
  const next = addMonthsToMonth(month, 1);

  return (
    <>
      <PageHeader
        title="Financeiro"
        description="Mensalidades, pagamentos e notas fiscais."
        actions={
          <nav className="month-nav" aria-label="Mês">
            <AppLink
              className="icon-button"
              to={{ name: 'billing', month: previous }}
              aria-label={`Mês anterior: ${formatMonth(previous)}`}
            >
              <Icon name="chevronLeft" />
            </AppLink>
            <strong className="capitalize">{formatMonth(month)}</strong>
            <AppLink
              className="icon-button"
              to={{ name: 'billing', month: next }}
              aria-label={`Próximo mês: ${formatMonth(next)}`}
            >
              <Icon name="chevronRight" />
            </AppLink>
          </nav>
        }
      />
      <div className="stack">
        <dl className="stat-grid">
          <StatCard
            label="Previsto no mês"
            value={formatCents(totals.expectedCents)}
            icon="wallet"
            tone="primary"
          />
          <StatCard
            label="Recebido"
            value={formatCents(totals.receivedCents)}
            icon="check"
            tone="success"
          />
          <StatCard
            label="Em aberto"
            value={formatCents(totals.openCents)}
            icon="clock"
            tone={totals.openCents > 0 ? 'warning' : 'neutral'}
          />
          <StatCard
            label="Atrasadas"
            value={String(totals.lateCount)}
            icon="alert"
            tone={totals.lateCount > 0 ? 'error' : 'neutral'}
          />
        </dl>
        <section className="card" aria-labelledby="billing-month">
          <h2 id="billing-month">Mensalidades de {formatMonth(month)}</h2>
          {charges.length === 0 ? (
            <EmptyState icon="wallet" title="Nenhuma mensalidade neste mês">
              Só aparecem alunos ativos com contrato vigente no mês.
            </EmptyState>
          ) : (
            <ChargeList charges={charges} commit={commit} show="student" />
          )}
        </section>
        {earlier.length > 0 && (
          <section className="card" aria-labelledby="billing-earlier">
            <h2 id="billing-earlier">Em aberto de meses anteriores</h2>
            <ChargeList charges={earlier} commit={commit} show="both" />
          </section>
        )}
        <section className="card" aria-labelledby="billing-invoices">
          <h2 id="billing-invoices">Notas fiscais a emitir</h2>
          {invoices.length === 0 ? (
            <p className="text-muted">
              Nenhuma nota pendente. Os pagamentos de alunos que precisam de NF
              aparecem aqui até serem marcados como emitidos.
            </p>
          ) : (
            <ChargeList charges={invoices} commit={commit} show="both" />
          )}
        </section>
      </div>
    </>
  );
}
