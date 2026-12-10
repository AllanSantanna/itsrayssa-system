import { useState } from 'react';
import type { AppData } from '../../app/appState';
import {
  deleteSchool,
  deleteSchoolPayment,
  setSchoolInvoiceIssued,
} from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Notice } from '../../shared/components/Notice';
import { formatDate, formatMonth } from '../../shared/dates/civilDate';
import { formatCents } from '../../shared/money/money';
import { SchoolDialog, SchoolPaymentDialog } from './SchoolDialogs';
import {
  receiptsTotal,
  schoolReceiptsForMonth,
  type School,
  type SchoolPayment,
  type SchoolReceipt,
} from './schools';

/**
 * Lista de valores recebidos de escolas, com NF emitida, editar e excluir.
 * `show="both"` inclui o mês de referência (ex.: notas a emitir).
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
  show: 'school' | 'both';
}) {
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
                <span className="list-row__title">{school.name}</span>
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

/**
 * Cartões do Financeiro para escolas de inglês: valores recebidos no mês e
 * escolas cadastradas.
 */
export function SchoolIncome({
  data,
  commit,
  month,
}: {
  data: AppData;
  commit: Commit;
  month: string;
}) {
  const [paying, setPaying] = useState(false);
  const [schoolForm, setSchoolForm] = useState<{
    school: School | null;
  } | null>(null);
  const [removing, setRemoving] = useState<School | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const receipts = schoolReceiptsForMonth(
    data.schools,
    data.schoolPayments,
    month,
  );
  const schools = [...data.schools].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR'),
  );
  const paymentsOf = (school: School) =>
    data.schoolPayments.filter((payment) => payment.schoolId === school.id)
      .length;

  async function remove(school: School) {
    const saved = await commit((state) => deleteSchool(state, school.id));
    setRemoving(null);
    if (saved) setMessage(`Escola ${school.name} excluída.`);
  }

  return (
    <>
      <section className="card" aria-labelledby="billing-schools">
        <div className="card__header">
          <h2 id="billing-schools">
            Escolas de inglês em {formatMonth(month)}
          </h2>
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
        {schools.length === 0 ? (
          <EmptyState
            icon="wallet"
            title="Nenhuma escola cadastrada"
            action={
              <Button
                icon="plus"
                onClick={() => setSchoolForm({ school: null })}
              >
                Cadastrar escola
              </Button>
            }
          >
            Cadastre as escolas de inglês que pagam você para registrar os
            valores recebidos junto com as mensalidades.
          </EmptyState>
        ) : (
          <>
            {receipts.length === 0 ? (
              <p className="text-muted">
                Nenhum valor de escola registrado neste mês.
              </p>
            ) : (
              <SchoolReceiptList
                receipts={receipts}
                schools={data.schools}
                commit={commit}
                show="school"
              />
            )}
            <div className="card__actions">
              <Button
                icon="plus"
                onClick={() => {
                  setMessage(null);
                  setPaying(true);
                }}
              >
                Registrar recebimento
              </Button>
            </div>
          </>
        )}
      </section>

      {schools.length > 0 && (
        <section className="card" aria-labelledby="billing-school-list">
          <div className="card__header">
            <h2 id="billing-school-list">Escolas cadastradas</h2>
            <Button
              variant="text"
              icon="plus"
              onClick={() => {
                setMessage(null);
                setSchoolForm({ school: null });
              }}
            >
              Nova escola
            </Button>
          </div>
          <ul className="list">
            {schools.map((school) => (
              <li key={school.id} className="list-row list-row--wrap">
                <span className="list-row__main">
                  <span className="list-row__title">{school.name}</span>
                  <span className="list-row__meta">
                    {school.needsInvoice ? 'Precisa de NF' : 'Sem NF'}
                  </span>
                </span>
                <span className="list-row__side">
                  <Button
                    variant="text"
                    aria-label={`Editar escola: ${school.name}`}
                    onClick={() => {
                      setMessage(null);
                      setSchoolForm({ school });
                    }}
                  >
                    Editar
                  </Button>
                  <Button
                    variant="text"
                    aria-label={`Excluir escola: ${school.name}`}
                    onClick={() => setRemoving(school)}
                  >
                    Excluir
                  </Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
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
      {schoolForm && (
        <SchoolDialog
          school={schoolForm.school}
          schools={data.schools}
          commit={commit}
          onClose={(saved) => {
            setSchoolForm(null);
            if (saved) setMessage(saved);
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Excluir ${removing.name}?`}
          confirmLabel="Excluir escola"
          onConfirm={() => remove(removing)}
          onCancel={() => setRemoving(null)}
        >
          <p>
            A escola e{' '}
            {paymentsOf(removing) === 1
              ? '1 recebimento registrado'
              : `${paymentsOf(removing)} recebimentos registrados`}{' '}
            serão apagados deste aparelho. Se houver dúvida, faça um backup
            antes.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
