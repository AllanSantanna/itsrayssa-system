import { useState } from 'react';
import { recordPayment, setVacation } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import { DateInput } from '../../shared/components/DateInput';
import { Modal } from '../../shared/components/Modal';
import { MoneyInput } from '../../shared/components/MoneyInput';
import { formatMonth, todayIso } from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import { readCents, readDate } from '../../shared/forms/formReaders';
import type { Charge } from './model';

type Outcome = 'paid' | 'vacation';

const outcomeOptions: readonly { value: Outcome; label: string }[] = [
  { value: 'paid', label: 'Pagou' },
  { value: 'vacation', label: 'Férias (não paga)' },
];

/**
 * Registra o que aconteceu com a mensalidade do mês: o pagamento (data,
 * valor e NF) ou férias, quando o aluno não paga aquele mês.
 */
export function PaymentDialog({
  charge,
  commit,
  onClose,
}: {
  charge: Charge;
  commit: Commit;
  /** O que foi gravado; `null` quando a janela foi fechada sem gravar. */
  onClose: (saved: Outcome | null) => void;
}) {
  const [outcome, setOutcome] = useState<Outcome>('paid');

  async function submit(form: FormData) {
    if (outcome === 'vacation') {
      const saved = await commit((state) =>
        setVacation(state, charge.student.id, charge.month, true),
      );
      if (!saved) return 'Não foi possível salvar as férias. Tente de novo.';
      onClose('vacation');
      return;
    }
    const paidOn = readDate(form, 'paidOn', 'a data do pagamento');
    const amountCents = readCents(form, 'amount', 'o valor recebido');
    const saved = await commit((state) =>
      recordPayment(state, {
        studentId: charge.student.id,
        month: charge.month,
        paidOn,
        amountCents,
        invoiceIssued: form.get('invoiceIssued') === 'on',
      }),
    );
    if (!saved) return 'Não foi possível salvar o pagamento. Tente de novo.';
    onClose('paid');
  }
  return (
    <Modal title="Registrar pagamento" onClose={() => onClose(null)}>
      <p className="text-muted dialog__lead">
        {charge.student.name}, mensalidade de {formatMonth(charge.month)}.
      </p>
      <Form label="Registrar pagamento" onSubmit={submit}>
        <ChoiceGroup
          legend="Neste mês"
          name="outcome"
          options={outcomeOptions}
          value={outcome}
          onChange={setOutcome}
        />
        {outcome === 'vacation' ? (
          <p className="text-muted">
            A mensalidade de {formatMonth(charge.month)} não será cobrada e não
            conta como atraso. Dá para desfazer depois.
          </p>
        ) : (
          <>
            <Field label="Data do pagamento">
              <DateInput
                name="paidOn"
                required
                defaultValue={charge.payment?.paidOn ?? todayIso()}
              />
            </Field>
            <Field label="Valor recebido">
              <MoneyInput
                name="amount"
                required
                defaultCents={charge.amountCents}
              />
            </Field>
            {charge.student.needsInvoice && (
              <Checkbox
                name="invoiceIssued"
                label="Nota fiscal já emitida"
                description="Se não, o pagamento entra na lista de notas a emitir."
                defaultChecked={charge.payment?.invoiceIssued ?? false}
              />
            )}
          </>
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
