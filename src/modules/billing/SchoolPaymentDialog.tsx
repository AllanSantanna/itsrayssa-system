import { useState } from 'react';
import { saveSchoolPayment } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { DateInput } from '../../shared/components/DateInput';
import { Modal } from '../../shared/components/Modal';
import { MoneyInput } from '../../shared/components/MoneyInput';
import { SelectInput } from '../../shared/components/SelectInput';
import { TextInput } from '../../shared/components/TextInput';
import { formatMonth, todayIso } from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import {
  FieldError,
  readCents,
  readDate,
  readText,
} from '../../shared/forms/formReaders';
import { newId } from '../../shared/validation';
import type { School } from '../schools/model';
import type { SchoolPayment } from './schools';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

/** Registra (ou corrige) um valor recebido de uma escola no mês. */
export function SchoolPaymentDialog({
  payment,
  schoolId: initialSchoolId = '',
  schools,
  month,
  commit,
  onClose,
}: {
  /** `null`: novo recebimento. */
  payment: SchoolPayment | null;
  /** Escola já escolhida num novo recebimento (ex.: a da linha clicada). */
  schoolId?: string;
  schools: readonly School[];
  /** Mês de referência de um novo recebimento. */
  month: string;
  commit: Commit;
  onClose: (message: string | null) => void;
}) {
  const sorted = schools
    .filter((item) => item.status === 'active' || item.id === payment?.schoolId)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
  const [schoolId, setSchoolId] = useState(
    payment?.schoolId ??
      (initialSchoolId || (sorted.length === 1 ? sorted[0]!.id : '')),
  );
  const school = schools.find((item) => item.id === schoolId);
  const reference = payment?.month ?? month;

  async function submit(form: FormData) {
    if (!school)
      throw new FieldError('schoolId', 'Escolha a escola que pagou.');
    const record: SchoolPayment = {
      id: payment?.id ?? newId(),
      schoolId: school.id,
      month: reference,
      amountCents: readCents(form, 'amount', 'o valor recebido'),
      receivedOn: readDate(form, 'receivedOn', 'a data do recebimento'),
      description: readText(form, 'description'),
      invoiceIssued: school.needsInvoice
        ? form.get('invoiceIssued') === 'on'
        : (payment?.invoiceIssued ?? false),
    };
    const saved = await commit((state) => saveSchoolPayment(state, record));
    if (!saved) return SAVE_ERROR;
    onClose(
      `Recebimento de ${school.name} (${formatMonth(reference)}) ${payment ? 'atualizado' : 'registrado'}.`,
    );
  }

  const title = payment ? 'Editar recebimento' : 'Registrar recebimento';
  return (
    <Modal title={title} onClose={() => onClose(null)}>
      <p className="text-muted dialog__lead">
        Referente a {formatMonth(reference)}.
      </p>
      <Form label={title} onSubmit={submit}>
        <Field label="Escola">
          <SelectInput
            name="schoolId"
            required
            placeholder="Selecione a escola"
            options={sorted.map((item) => ({
              value: item.id,
              label: item.name,
            }))}
            value={schoolId}
            onChange={setSchoolId}
          />
        </Field>
        <Field label="Valor recebido">
          <MoneyInput
            // Trocar a escola num recebimento novo traz o valor combinado dela.
            key={payment ? payment.id : schoolId}
            name="amount"
            required
            {...(payment
              ? { defaultCents: payment.amountCents }
              : school && school.monthlyFeeCents > 0
                ? { defaultCents: school.monthlyFeeCents }
                : {})}
          />
        </Field>
        <Field label="Data do recebimento">
          <DateInput
            name="receivedOn"
            required
            defaultValue={payment?.receivedOn ?? todayIso()}
          />
        </Field>
        <Field label="Descrição" hint="Opcional. Ex.: aulas de novembro.">
          <TextInput
            name="description"
            autoComplete="off"
            defaultValue={payment?.description}
          />
        </Field>
        {school?.needsInvoice && (
          <Checkbox
            name="invoiceIssued"
            label="Nota fiscal já emitida"
            description="Se não, o valor entra na lista de notas a emitir."
            defaultChecked={payment?.invoiceIssued ?? false}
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
