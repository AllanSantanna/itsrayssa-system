import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import {
  deleteSchoolPayment,
  setSchoolInvoiceIssued,
} from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import type { School } from '../schools/model';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Notice } from '../../shared/components/Notice';
import { formatDate, formatMonth } from '../../shared/dates/civilDate';
import { useAmounts } from '../../shared/money/useAmounts';
import { SchoolPaymentDialog } from './SchoolPaymentDialog';
import {
  receiptsTotal,
  schoolChargesForMonth,
  schoolReceiptsForMonth,
  type SchoolCharge,
  type SchoolPayment,
  type SchoolReceipt,
} from './schools';

/**
 * Lista de valores recebidos de escolas, com NF emitida, editar e excluir.
 * `show="both"` inclui o mês de referência (ex.: notas a emitir); `"month"`
 * destaca só o mês (na ficha da escola).
 */
export function SchoolReceiptList({
  receipts,
  schools,
  commit,
  show,
}: {
  receipts: readonly SchoolReceipt[];
  schools: readonly School[];
  commit: Commit;
  show: 'school' | 'month' | 'both';
}) {
  const { formatCents } = useAmounts();
  const [editing, setEditing] = useState<SchoolPayment | null>(null);
  const [removing, setRemoving] = useState<SchoolReceipt | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function remove(receipt: SchoolReceipt) {
    const saved = await commit((state) =>
      deleteSchoolPayment(state, receipt.payment.id),
    );
    setRemoving(null);
    if (saved)
      setMessage(
        `Recebimento de ${receipt.school.name} (${formatMonth(receipt.payment.month)}) excluído.`,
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
        {receipts.map((receipt) => {
          const { school, payment } = receipt;
          const what = `${school.name}, ${formatMonth(payment.month)}`;
          return (
            <li key={payment.id} className="list-row list-row--wrap">
              <div className="list-row__main">
                {show === 'month' ? (
                  <span className="list-row__title capitalize">
                    {formatMonth(payment.month)}
                  </span>
                ) : (
                  <AppLink
                    className="list-row__title"
                    to={{ name: 'school', id: school.id }}
                  >
                    {school.name}
                  </AppLink>
                )}
                <span className="list-row__meta">
                  {show === 'both' && `${formatMonth(payment.month)} · `}
                  {formatCents(payment.amountCents)} · recebido em{' '}
                  {formatDate(payment.receivedOn)}
                  {payment.description && ` · ${payment.description}`}
                </span>
              </div>
              <div className="list-row__side">
                <Badge tone="success" icon="check">
                  Recebido
                </Badge>
                {school.needsInvoice && (
                  <Checkbox
                    label={
                      <>
                        NF emitida<span className="sr-only">: {what}</span>
                      </>
                    }
                    checked={payment.invoiceIssued}
                    onChange={(issued) =>
                      void commit((state) =>
                        setSchoolInvoiceIssued(state, payment.id, issued),
                      )
                    }
                  />
                )}
                <Button
                  variant="text"
                  aria-label={`Editar recebimento: ${what}`}
                  onClick={() => {
                    setMessage(null);
                    setEditing(payment);
                  }}
                >
                  Editar
                </Button>
                <Button
                  variant="text"
                  aria-label={`Excluir recebimento: ${what}`}
                  onClick={() => setRemoving(receipt)}
                >
                  Excluir
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {editing && (
        <SchoolPaymentDialog
          payment={editing}
          schools={schools}
          month={editing.month}
          commit={commit}
          onClose={(saved) => {
            setEditing(null);
            if (saved) setMessage(saved);
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Excluir este recebimento?"
          confirmLabel="Excluir recebimento"
          onConfirm={() => remove(removing)}
          onCancel={() => setRemoving(null)}
        >
          <p>
            O valor de {formatCents(removing.payment.amountCents)} recebido de{' '}
            {removing.school.name} em {formatDate(removing.payment.receivedOn)}{' '}
            será apagado.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

/** Situação do pagamento da escola no mês, em texto e cor. */
export function SchoolChargeBadge({ charge }: { charge: SchoolCharge }) {
  if (charge.status === 'paid')
    return (
      <Badge tone="success" icon="check">
        Recebido
      </Badge>
    );
  if (charge.status === 'late')
    return (
      <Badge tone="error" icon="alert">
        Atrasado
      </Badge>
    );
  return (
    <Badge tone="warning" icon="clock">
      A vencer
    </Badge>
  );
}

/**
 * Pagamentos de escolas por mês: previsto, situação e o botão para registrar
 * o recebimento. `show`: o que a linha destaca (escola, mês ou os dois).
 */
export function SchoolChargeList({
  charges,
  schools,
  commit,
  show,
}: {
  charges: readonly SchoolCharge[];
  schools: readonly School[];
  commit: Commit;
  show: 'school' | 'month' | 'both';
}) {
  const { formatCents } = useAmounts();
  const [paying, setPaying] = useState<SchoolCharge | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  return (
    <>
      {message && (
        <Notice tone="success" live>
          {message}
        </Notice>
      )}
      <ul className="list">
        {charges.map((charge) => {
          const what = `${charge.school.name}, ${formatMonth(charge.month)}`;
          return (
            <li
              key={`${charge.school.id}|${charge.month}`}
              className="list-row list-row--wrap"
            >
              <div className="list-row__main">
                {show === 'month' ? (
                  <span className="list-row__title capitalize">
                    {formatMonth(charge.month)}
                  </span>
                ) : (
                  <AppLink
                    className="list-row__title"
                    to={{ name: 'school', id: charge.school.id }}
                  >
                    {charge.school.name}
                  </AppLink>
                )}
                <span className="list-row__meta">
                  {show === 'both' && `${formatMonth(charge.month)} · `}
                  {charge.status === 'paid'
                    ? `recebido ${formatCents(charge.receivedCents)}${
                        charge.receipts.length > 1
                          ? ` em ${charge.receipts.length} vezes`
                          : ` em ${formatDate(charge.receipts[0]!.receivedOn)}`
                      }`
                    : `${formatCents(charge.expectedCents)} · vence em ${formatDate(charge.dueDate)}`}
                </span>
              </div>
              <div className="list-row__side">
                <SchoolChargeBadge charge={charge} />
                {charge.status !== 'paid' && (
                  <Button
                    icon="check"
                    aria-label={`Registrar recebimento: ${what}`}
                    onClick={() => {
                      setMessage(null);
                      setPaying(charge);
                    }}
                  >
                    Registrar recebimento
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {paying && (
        <SchoolPaymentDialog
          payment={null}
          schoolId={paying.school.id}
          schools={schools}
          month={paying.month}
          commit={commit}
          onClose={(saved) => {
            setPaying(null);
            if (saved) setMessage(saved);
          }}
        />
      )}
    </>
  );
}

/**
 * Cartão do Financeiro para escolas de inglês: pagamentos previstos no mês,
 * situação de cada escola e valores recebidos.
 */
export function SchoolIncome({
  data,
  commit,
  month,
  today,
}: {
  data: AppData;
  commit: Commit;
  month: string;
  today: string;
}) {
  const { formatCents } = useAmounts();
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const charges = schoolChargesForMonth(
    data.schools,
    data.schoolPayments,
    month,
    today,
  );
  const receipts = schoolReceiptsForMonth(
    data.schools,
    data.schoolPayments,
    month,
  );
  const active = data.schools.filter((school) => school.status === 'active');

  return (
    <section className="card" aria-labelledby="billing-schools">
      <div className="card__header">
        <h2 id="billing-schools">Escolas de inglês em {formatMonth(month)}</h2>
        {receipts.length > 0 && (
          <Badge tone="success" icon="wallet">
            {`Recebido: ${formatCents(receiptsTotal(receipts))}`}
          </Badge>
        )}
      </div>
      {message && (
        <Notice tone="success" live>
          {message}
        </Notice>
      )}
      {data.schools.length === 0 ? (
        <EmptyState
          icon="school"
          title="Nenhuma escola cadastrada"
          action={
            <AppLink
              to={{ name: 'school-new' }}
              className="button button--secondary"
            >
              Cadastrar escola
            </AppLink>
          }
        >
          Cadastre na aba Escolas as escolas de inglês que pagam você. Os
          pagamentos delas aparecem aqui junto com as mensalidades.
        </EmptyState>
      ) : (
        <>
          {charges.length === 0 ? (
            <p className="text-muted">
              Nenhum pagamento de escola previsto ou recebido neste mês.
            </p>
          ) : (
            <SchoolChargeList
              charges={charges}
              schools={data.schools}
              commit={commit}
              show="school"
            />
          )}
          {receipts.length > 0 && (
            <>
              <h3 className="card__subtitle">Valores recebidos</h3>
              <SchoolReceiptList
                receipts={receipts}
                schools={data.schools}
                commit={commit}
                show="school"
              />
            </>
          )}
          {active.length > 0 && (
            <div className="card__actions">
              <Button
                icon="plus"
                onClick={() => {
                  setMessage(null);
                  setPaying(true);
                }}
              >
                Outro recebimento
              </Button>
            </div>
          )}
        </>
      )}
      {paying && (
        <SchoolPaymentDialog
          payment={null}
          schools={data.schools}
          month={month}
          commit={commit}
          onClose={(saved) => {
            setPaying(false);
            if (saved) setMessage(saved);
          }}
        />
      )}
    </section>
  );
}
