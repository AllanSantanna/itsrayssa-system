import { recordPayment } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { DateInput } from '../../shared/components/DateInput';
import { Modal } from '../../shared/components/Modal';
import { MoneyInput } from '../../shared/components/MoneyInput';
import { formatMonth, todayIso } from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import { readCents, readDate } from '../../shared/forms/formReaders';
import type { Charge } from './model';

/** Registra o pagamento de uma mensalidade (data, valor e NF). */
export function PaymentDialog({
  charge,
  commit,
  onClose,
}: {
  charge: Charge;
  commit: Commit;
  /** `saved`: o pagamento foi gravado. */
  onClose: (saved: boolean) => void;
}) {
  async function submit(form: FormData) {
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
    onClose(true);
  }
  return (
    <Modal title="Registrar pagamento" onClose={() => onClose(false)}>
      <p className="text-muted dialog__lead">
        {charge.student.name}, mensalidade de {formatMonth(charge.month)}.
      </p>
      <Form label="Registrar pagamento" onSubmit={submit}>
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
        <div className="form-actions">
          <ActionButton type="submit" icon="check">
            Confirmar
          </ActionButton>
          <Button onClick={() => onClose(false)}>Cancelar</Button>
        </div>
      </Form>
    </Modal>
  );
}
