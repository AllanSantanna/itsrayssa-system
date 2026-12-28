import type { AppData } from '../../app/appState';
import type { Commit } from '../../app/useAppState';
import type { Student } from '../students/model';
import { EmptyState } from '../../shared/components/EmptyState';
import { StatCard } from '../../shared/components/StatCard';
import { todayIso } from '../../shared/dates/civilDate';
import { useAmounts } from '../../shared/money/useAmounts';
import { ChargeList } from './ChargeList';
import { chargesOfStudent, monthTotals } from './model';

/** Aba Financeiro da ficha: mensalidades do contrato, pagas e em aberto. */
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
  const charges = chargesOfStudent(student, data, todayIso());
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
        <h2 id="student-charges">Mensalidades</h2>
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
    </div>
  );
}
