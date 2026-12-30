import { useState } from 'react';
import type { AppData } from '../../app/appState';
import type { Commit } from '../../app/useAppState';
import type { Student } from '../students/model';
import { Button } from '../../shared/components/Button';
import { EmptyState } from '../../shared/components/EmptyState';
import { Notice } from '../../shared/components/Notice';
import { StatCard } from '../../shared/components/StatCard';
import { todayIso } from '../../shared/dates/civilDate';
import { useAmounts } from '../../shared/money/useAmounts';
import { AdvancePaymentDialog } from './AdvancePaymentDialog';
import { ChargeList } from './ChargeList';
import { advanceMonths, chargesOfStudent, monthTotals } from './model';

/**
 * Aba Financeiro da ficha: mensalidades do contrato, pagas e em aberto, e o
 * registro de pagamento antecipado de meses futuros.
 */
export function StudentBilling({
  data,
  commit,
  student,
}: {
  data: AppData;
  commit: Commit;
  student: Student;
}) {
  const { formatCents } = useAmounts();
  const [advancing, setAdvancing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const today = todayIso();
  const charges = chargesOfStudent(student, data, today);
  const payable = advanceMonths(student, data, today);
  const totals = monthTotals(charges);
  const invoices = charges.filter((charge) => charge.invoicePending).length;
  return (
    <div className="stack">
      <dl className="stat-grid">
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
        <StatCard
          label="NF a emitir"
          value={String(invoices)}
          icon="receipt"
          tone={invoices > 0 ? 'accent' : 'neutral'}
        />
      </dl>
      <section className="card" aria-labelledby="student-charges">
        <div className="card__header">
          <h2 id="student-charges">Mensalidades</h2>
          {payable.length > 0 && (
            <Button
              icon="plus"
              onClick={() => {
                setMessage(null);
                setAdvancing(true);
              }}
            >
              Pagamento antecipado
            </Button>
          )}
        </div>
        {message && (
          <Notice tone="success" live>
            {message}
          </Notice>
        )}
        {charges.length === 0 ? (
          <EmptyState icon="wallet" title="Nenhuma mensalidade até agora">
            {student.status === 'inactive'
              ? 'Aluno inativo não gera mensalidades novas.'
              : !student.hasContract
                ? student.chargesMonthly
                  ? 'As mensalidades aparecem a partir do mês de início das mensalidades.'
                  : 'Aluno sem contrato e sem mensalidade. Para cobrar, edite o aluno e marque “Gera mensalidade”.'
                : 'As mensalidades aparecem a partir do mês de início do contrato.'}
          </EmptyState>
        ) : (
          <ChargeList charges={charges} commit={commit} show="month" />
        )}
      </section>
      {advancing && (
        <AdvancePaymentDialog
          student={student}
          months={payable}
          commit={commit}
          onClose={(saved) => {
            setAdvancing(false);
            setMessage(saved);
          }}
        />
      )}
    </div>
  );
}
