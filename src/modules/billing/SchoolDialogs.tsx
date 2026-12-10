import { useState } from 'react';
import { saveSchool, saveSchoolPayment } from '../../app/commands';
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
  readRequiredText,
  readText,
} from '../../shared/forms/formReaders';
import { newId } from '../../shared/validation';
import type { School, SchoolPayment } from './schools';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

/** Cadastro e edição de uma escola de inglês. */
export function SchoolDialog({
  school,
  schools,
  commit,
  onClose,
}: {
  /** `null`: nova escola. */
  school: School | null;
  schools: readonly School[];
  commit: Commit;
  onClose: (message: string | null) => void;
}) {
  async function submit(form: FormData) {
    const name = readRequiredText(form, 'name', 'o nome da escola');
    const repeated = schools.some(
      (item) =>
        item.id !== school?.id &&
        item.name.localeCompare(name, 'pt-BR', { sensitivity: 'base' }) === 0,
    );
    if (repeated)
      throw new FieldError('name', 'Já existe uma escola com esse nome.');
    const saved = await commit((state) =>
      saveSchool(state, {
        id: school?.id ?? newId(),
        name,
        needsInvoice: form.get('needsInvoice') === 'on',
      }),
    );
    if (!saved) return SAVE_ERROR;
    onClose(
      school ? `Escola ${name} atualizada.` : `Escola ${name} cadastrada.`,
    );
  }
  const title = school ? 'Editar escola' : 'Nova escola';
  return (
    <Modal title={title} onClose={() => onClose(null)}>
      <Form label={title} onSubmit={submit}>
        <Field label="Nome da escola">
          <TextInput
            name="name"
            autoComplete="off"
            required
            defaultValue={school?.name}
          />
        </Field>
        <Checkbox
          name="needsInvoice"
          label="Precisa de nota fiscal"
          description="Os valores recebidos entram na lista de notas a emitir."
          defaultChecked={school?.needsInvoice ?? false}
        />
        <div className="form-actions">
          <ActionButton type="submit" icon="check">
            Salvar escola
          </ActionButton>
          <Button onClick={() => onClose(null)}>Cancelar</Button>
        </div>
      </Form>
    </Modal>
  );
}

/** Registra (ou corrige) um valor recebido de uma escola no mês. */
export function SchoolPaymentDialog({
  payment,
  schools,
  month,
  commit,
  onClose,
}: {
  /** `null`: novo recebimento. */
  payment: SchoolPayment | null;
  schools: readonly School[];
  /** Mês de referência de um novo recebimento. */
  month: string;
  commit: Commit;
  onClose: (message: string | null) => void;
}) {
  const sorted = [...schools].sort((a, b) =>
    a.name.localeCompare(b.name, 'pt-BR'),
  );
  const [schoolId, setSchoolId] = useState(
    payment?.schoolId ?? (sorted.length === 1 ? sorted[0]!.id : ''),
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
            name="amount"
            required
            {...(payment ? { defaultCents: payment.amountCents } : {})}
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
