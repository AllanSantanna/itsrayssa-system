import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import type { Commit } from '../../app/useAppState';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { SearchInput } from '../../shared/components/SearchInput';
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
  CHARGE_FILTERS,
  chargesForMonth,
  countByFilter,
  filterCharges,
  invoicesToIssue,
  monthTotals,
  openCharges,
  type ChargeFilter,
  type ChargeOrder,
} from './model';

const filterLabels: Record<ChargeFilter, string> = {
  all: 'Todas',
  open: 'A receber',
  late: 'Atrasadas',
  paid: 'Pagas',
  invoice: 'NF pendente',
};
const orderOptions: readonly { value: ChargeOrder; label: string }[] = [
  { value: 'due', label: 'Vencimento' },
  { value: 'name', label: 'Nome' },
];
const INVOICES_ID = 'billing-invoices';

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
  const [filter, setFilter] = useState<ChargeFilter>('all');
  const [order, setOrder] = useState<ChargeOrder>('due');
  const [term, setTerm] = useState('');
  const today = todayIso();
  const month = requested ?? monthOf(today);
  const charges = chargesForMonth(data.students, data.payments, month, today);
  const totals = monthTotals(charges);
  const counts = countByFilter(charges);
  const visible = filterCharges(charges, filter, term, order);
  const filterOptions = CHARGE_FILTERS.map((value) => ({
    value,
    label: `${filterLabels[value]} (${counts[value]})`,
  }));
  const earlier = openCharges(data.students, data.payments, today).filter(
    (charge) => charge.month < month,
  );
  const invoices = invoicesToIssue(data.students, data.payments);
  const invoicesCents = invoices.reduce(
    (total, charge) => total + charge.amountCents,
    0,
  );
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
        {invoices.length > 0 && (
          <Notice tone="warning">
            <span>
              {invoices.length === 1
                ? '1 nota fiscal a emitir'
                : `${invoices.length} notas fiscais a emitir`}{' '}
              ({formatCents(invoicesCents)}).
            </span>
            <span>
              <Button
                icon="receipt"
                onClick={() => document.getElementById(INVOICES_ID)?.focus()}
              >
                Ver notas
              </Button>
            </span>
          </Notice>
        )}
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
            <>
              <div className="toolbar">
                <SearchInput
                  label="Buscar aluno nas mensalidades"
                  placeholder="Buscar aluno"
                  value={term}
                  onChange={setTerm}
                />
                <ChoiceGroup
                  legend="Mostrar"
                  name="charge-filter"
                  options={filterOptions}
                  value={filter}
                  onChange={setFilter}
                />
                <ChoiceGroup
                  legend="Ordenar por"
                  name="charge-order"
                  options={orderOptions}
                  value={order}
                  onChange={setOrder}
                />
              </div>
              <p className="sr-only" role="status">
                {visible.length === 1
                  ? '1 mensalidade encontrada.'
                  : `${visible.length} mensalidades encontradas.`}
              </p>
              {visible.length === 0 ? (
                <EmptyState
                  icon="search"
                  title="Nenhuma mensalidade encontrada"
                >
                  Confira a busca ou mude o filtro.
                </EmptyState>
              ) : (
                <ChargeList charges={visible} commit={commit} show="student" />
              )}
            </>
          )}
        </section>
        {earlier.length > 0 && (
          <section className="card" aria-labelledby="billing-earlier">
            <h2 id="billing-earlier">Em aberto de meses anteriores</h2>
            <ChargeList charges={earlier} commit={commit} show="both" />
          </section>
        )}
        <section
          className="card"
          id={INVOICES_ID}
          tabIndex={-1}
          aria-labelledby="billing-invoices-title"
        >
          <div className="card__header">
            <h2 id="billing-invoices-title">Notas fiscais a emitir</h2>
            {invoices.length > 0 && (
              <Badge tone="warning" icon="receipt">
                {invoices.length === 1
                  ? '1 pendente'
                  : `${invoices.length} pendentes`}
              </Badge>
            )}
          </div>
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
