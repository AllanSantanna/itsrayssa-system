import { useState } from 'react';
import { AppLink } from '../../app/AppLink';
import {
  deletePayment,
  setInvoiceIssued,
  setVacation,
} from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { initials } from '../students/model';
import { Avatar } from '../../shared/components/Avatar';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { Notice } from '../../shared/components/Notice';
import {
  formatDate,
  formatMonth,
  monthOf,
  todayIso,
} from '../../shared/dates/civilDate';
import { useAmounts } from '../../shared/money/useAmounts';
import { ChargeBadge } from './ChargeBadge';
import type { Charge } from './model';
import { PaymentDialog } from './PaymentDialog';

/**
 * Lista de mensalidades com as ações de cada uma: registrar pagamento,
 * marcar a NF como emitida e desfazer um pagamento.
 */
export function ChargeList({
  charges,
  commit,
  show,
}: {
  charges: readonly Charge[];
  commit: Commit;
  /** `student`: linha mostra o aluno; `month`: mostra o mês (ficha do aluno). */
  show: 'student' | 'month' | 'both';
}) {
  const { formatCents } = useAmounts();
  const [paying, setPaying] = useState<Charge | null>(null);
  const [undoing, setUndoing] = useState<Charge | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function undo(charge: Charge) {
    const payment = charge.payment;
    if (!payment) return;
    const saved = await commit((state) => deletePayment(state, payment.id));
    setUndoing(null);
    if (saved)
      setMessage(
        `Pagamento de ${charge.student.name} (${formatMonth(charge.month)}) desfeito.`,
      );
  }

  async function endVacation(charge: Charge) {
    setMessage(null);
    const saved = await commit((state) =>
      setVacation(state, charge.student.id, charge.month, false),
    );
    if (saved)
      setMessage(
        `Férias de ${charge.student.name} (${formatMonth(charge.month)}) desfeitas. A mensalidade voltou a ficar em aberto.`,
      );
  }

  return (
    <>
      {message && (
        <Notice tone="success" live>
          {message}
        </Notice>
      )}
      <ul className="list">
        {charges.map((charge) => {
          const what =
            show === 'month'
              ? formatMonth(charge.month)
              : `${charge.student.name}, ${formatMonth(charge.month)}`;
          return (
            <li
              key={`${charge.student.id}|${charge.month}`}
              className="list-row list-row--wrap"
            >
              {show !== 'month' && (
                <Avatar
                  name={charge.student.name}
                  initials={initials(charge.student.name)}
                />
              )}
              <div className="list-row__main">
                {show === 'month' ? (
                  <span className="list-row__title capitalize">
                    {formatMonth(charge.month)}
                  </span>
                ) : (
                  <AppLink
                    className="list-row__title"
                    to={{
                      name: 'student',
                      id: charge.student.id,
                      tab: 'financeiro',
                    }}
                  >
                    {charge.student.name}
                  </AppLink>
                )}
                <span className="list-row__meta">
                  {show === 'both' && `${formatMonth(charge.month)} · `}
                  {charge.status === 'vacation'
                    ? 'férias, sem cobrança'
                    : `${formatCents(charge.amountCents)} · ${
                        charge.payment
                          ? `pago em ${formatDate(charge.payment.paidOn)}`
                          : `vence em ${formatDate(charge.dueDate)}`
                      }`}
                </span>
              </div>
              <div className="list-row__side">
                <ChargeBadge charge={charge} />
                {charge.payment && charge.student.needsInvoice && (
                  <Checkbox
                    label={
                      <>
                        NF emitida<span className="sr-only">: {what}</span>
                      </>
                    }
                    checked={charge.payment.invoiceIssued}
                    onChange={(issued) => {
                      const payment = charge.payment;
                      if (payment)
                        void commit((state) =>
                          setInvoiceIssued(state, payment.id, issued),
                        );
                    }}
                  />
                )}
                {charge.status === 'vacation' ? (
                  <Button
                    variant="text"
                    aria-label={`Desfazer férias: ${what}`}
                    onClick={() => void endVacation(charge)}
                  >
                    Desfazer férias
                  </Button>
                ) : charge.payment ? (
                  <Button
                    variant="text"
                    aria-label={`Desfazer pagamento: ${what}`}
                    onClick={() => setUndoing(charge)}
                  >
                    Desfazer
                  </Button>
                ) : (
                  <Button
                    icon="check"
                    aria-label={`Registrar pagamento: ${what}`}
                    onClick={() => {
                      setMessage(null);
                      setPaying(charge);
                    }}
                  >
                    Registrar pagamento
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {paying && (
        <PaymentDialog
          charge={paying}
          commit={commit}
          onClose={(saved) => {
            if (saved === 'paid')
              setMessage(
                `Pagamento de ${paying.student.name} (${formatMonth(paying.month)}) registrado.`,
              );
            if (saved === 'vacation')
              setMessage(
                `Férias de ${paying.student.name} em ${formatMonth(paying.month)}: sem cobrança neste mês.`,
              );
            setPaying(null);
          }}
        />
      )}
      {undoing && (
        <ConfirmDialog
          title="Desfazer este pagamento?"
          confirmLabel="Desfazer pagamento"
          onConfirm={() => undo(undoing)}
          onCancel={() => setUndoing(null)}
        >
          <p>
            O registro do pagamento de {undoing.student.name} referente a{' '}
            {formatMonth(undoing.month)} será apagado, e a mensalidade{' '}
            {undoing.month > monthOf(todayIso())
              ? 'só volta a aparecer quando o mês chegar.'
              : 'volta a ficar em aberto.'}
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
