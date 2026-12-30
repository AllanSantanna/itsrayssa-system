import { useState } from 'react';
import { recordAdvancePayment } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import type { Student } from '../students/model';
import { ActionButton } from '../../shared/components/ActionButton';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { DateInput } from '../../shared/components/DateInput';
import { Modal } from '../../shared/components/Modal';
import { MoneyInput } from '../../shared/components/MoneyInput';
import { NumberStepper } from '../../shared/components/NumberStepper';
import {
  formatMonth,
  monthsBetween,
  todayIso,
} from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import {
  readCents,
  readDate,
  readInteger,
} from '../../shared/forms/formReaders';

/** `janeiro de 2027 a março de 2027`, ou a lista se houver meses pulados. */
function monthsText(months: readonly string[]): string {
  const first = months[0];
  const last = months.at(-1);
  if (!first || !last) return '';
  if (first === last) return formatMonth(first);
  return monthsBetween(first, last).length === months.length
    ? `${formatMonth(first)} a ${formatMonth(last)}`
    : months.map(formatMonth).join(', ');
}

/**
 * Registra um pagamento que cobre um ou mais meses futuros. A professora
 * informa quantos meses e o valor total; cada mês vira uma mensalidade paga.
 */
export function AdvancePaymentDialog({
  student,
  months,
  commit,
  onClose,
}: {
  student: Student;
  /** Meses que podem ser pagos agora (`advanceMonths`), em ordem. */
  months: readonly string[];
  commit: Commit;
  /** Confirmação para mostrar; `null` quando fechou sem gravar. */
  onClose: (message: string | null) => void;
}) {
  const [count, setCount] = useState('1');
  const covered = months.slice(0, Number(count));
  const valid = Number(count) >= 1 && Number(count) <= months.length;

  async function submit(form: FormData) {
    const quantity = readInteger(form, 'months', 'a quantidade de meses', {
      min: 1,
      max: months.length,
    });
    const paidOn = readDate(form, 'paidOn', 'a data do pagamento');
    const totalCents = readCents(form, 'total', 'o valor total recebido');
    const paidMonths = months.slice(0, quantity);
    const saved = await commit((state) =>
      recordAdvancePayment(state, {
        studentId: student.id,
        months: paidMonths,
        totalCents,
        paidOn,
        invoiceIssued: form.get('invoiceIssued') === 'on',
      }),
    );
    if (!saved) return 'Não foi possível salvar o pagamento. Tente de novo.';
    onClose(
      `Pagamento antecipado de ${student.name} registrado: ${monthsText(paidMonths)}.`,
    );
  }

  return (
    <Modal title="Registrar pagamento antecipado" onClose={() => onClose(null)}>
      <p className="text-muted dialog__lead">
        {student.name}, mensalidades dos próximos meses.
      </p>
      <Form label="Registrar pagamento antecipado" onSubmit={submit}>
        <Field
          label="Quantos meses?"
          hint={
            valid ? `Paga: ${monthsText(covered)}.` : `De 1 a ${months.length}.`
          }
        >
          <NumberStepper
            label="meses antecipados"
            name="months"
            min={1}
            max={months.length}
            required
            value={count}
            onChange={setCount}
          />
        </Field>
        <Field label="Data do pagamento">
          <DateInput name="paidOn" required defaultValue={todayIso()} />
        </Field>
        <Field
          label="Valor total recebido"
          hint="Se houve desconto, ajuste. O total é dividido igualmente entre os meses."
        >
          {/* A quantidade de meses muda o total sugerido. */}
          <MoneyInput
            key={covered.length}
            name="total"
            required
            defaultCents={student.monthlyFeeCents * covered.length}
          />
        </Field>
        {student.needsInvoice && (
          <Checkbox
            name="invoiceIssued"
            label="Notas fiscais já emitidas"
            description="Se não, cada mês pago entra na lista de notas a emitir."
          />
        )}
        <div className="form-actions">
          <ActionButton type="submit" icon="check">
            Confirmar
          </ActionButton>
          <Button onClick={() => onClose(null)}>Cancelar</Button>
        </div>
      </Form>
    </Modal>
  );
}
