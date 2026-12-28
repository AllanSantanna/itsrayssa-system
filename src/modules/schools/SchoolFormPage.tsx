import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { deleteSchool, saveSchool } from '../../app/commands';
import { useNavigation } from '../../app/navigationContext';
import type { Commit } from '../../app/useAppState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { DateInput } from '../../shared/components/DateInput';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { MoneyInput } from '../../shared/components/MoneyInput';
import { NumberStepper } from '../../shared/components/NumberStepper';
import { PageHeader } from '../../shared/components/PageHeader';
import { PhoneInput } from '../../shared/components/PhoneInput';
import { TextArea } from '../../shared/components/TextArea';
import { TextInput } from '../../shared/components/TextInput';
import { todayIso } from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import {
  FieldError,
  readCents,
  readDate,
  readInteger,
  readRequiredText,
  readText,
} from '../../shared/forms/formReaders';
import { isCompletePhone } from '../../shared/phone/phone';
import { newId } from '../../shared/validation';
import { formatCnpj, isValidCnpj, type School } from './model';

const SAVE_ERROR =
  'Não foi possível salvar. Os dados anteriores foram preservados; tente de novo.';

/** Cadastro e edição da escola. */
export function SchoolFormPage({
  data,
  commit,
  schoolId,
}: {
  data: AppData;
  commit: Commit;
  schoolId: string | null;
}) {
  const { navigate } = useNavigation();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const current =
    schoolId === null
      ? null
      : (data.schools.find((school) => school.id === schoolId) ?? null);

  if (schoolId !== null && current === null) return <SchoolNotFound />;

  const back = current
    ? { name: 'school' as const, id: current.id }
    : { name: 'schools' as const };

  async function submit(form: FormData) {
    const email = readText(form, 'email');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new FieldError(
        'email',
        'Confira o e-mail (ex.: financeiro@escola.com).',
      );
    const phone = readText(form, 'phone');
    if (phone && !isCompletePhone(phone))
      throw new FieldError(
        'phone',
        'Confira o telefone: informe o DDD e o número, ex.: (11) 91234-5678.',
      );
    const cnpj = readText(form, 'cnpj');
    if (cnpj && !isValidCnpj(cnpj))
      throw new FieldError(
        'cnpj',
        'Confira o CNPJ: são 14 números, ex.: 12.345.678/0001-95.',
      );
    const school: School = {
      id: current?.id ?? newId(),
      name: readRequiredText(form, 'name', 'o nome da escola'),
      contactName: readText(form, 'contactName'),
      phone,
      email,
      cnpj,
      address: readText(form, 'address'),
      startDate: readDate(form, 'startDate', 'o início da parceria'),
      monthlyFeeCents: readText(form, 'monthlyFee')
        ? readCents(form, 'monthlyFee', 'o valor combinado')
        : 0,
      paymentDay: readInteger(form, 'paymentDay', 'o dia do pagamento', {
        min: 1,
        max: 31,
      }),
      needsInvoice: form.get('needsInvoice') === 'on',
      notes: readText(form, 'notes'),
      status: form.get('status') === 'inactive' ? 'inactive' : 'active',
      createdAt: current?.createdAt ?? new Date().toISOString(),
    };
    const saved = await commit((state) => saveSchool(state, school));
    if (!saved) return SAVE_ERROR;
    navigate(
      { name: 'school', id: school.id },
      {
        replace: true,
        flash: current ? 'Dados da escola atualizados.' : 'Escola cadastrada.',
      },
    );
  }

  async function remove(school: School) {
    const saved = await commit((state) => deleteSchool(state, school.id));
    setConfirmDelete(false);
    if (saved)
      navigate(
        { name: 'schools' },
        { replace: true, flash: `${school.name} foi excluída.` },
      );
  }

  const paymentCount = current
    ? data.schoolPayments.filter((payment) => payment.schoolId === current.id)
        .length
    : 0;

  return (
    <div className="page-narrow">
      <PageHeader
        title={current ? 'Editar escola' : 'Nova escola'}
        description={current?.name}
        back={
          <AppLink to={back} className="back-link">
            <Icon name="arrowLeft" size={16} />
            {current ? current.name : 'Escolas'}
          </AppLink>
        }
      />
      <Form label={current ? 'Editar escola' : 'Nova escola'} onSubmit={submit}>
        <section className="card" aria-labelledby="school-contact">
          <h2 id="school-contact">Escola e contato</h2>
          <div className="form-grid">
            <div className="span-2">
              <Field label="Nome da escola">
                <TextInput
                  name="name"
                  autoComplete="off"
                  required
                  defaultValue={current?.name}
                />
              </Field>
            </div>
            <div className="span-2">
              <Field
                label="Contato responsável"
                hint="Quem cuida dos pagamentos na escola."
              >
                <TextInput
                  name="contactName"
                  autoComplete="off"
                  defaultValue={current?.contactName}
                />
              </Field>
            </div>
            <Field label="Telefone ou WhatsApp" hint="Com DDD.">
              <PhoneInput name="phone" defaultValue={current?.phone ?? ''} />
            </Field>
            <Field label="E-mail">
              <TextInput
                type="email"
                name="email"
                autoComplete="off"
                defaultValue={current?.email}
              />
            </Field>
          </div>
        </section>

        <section className="card" aria-labelledby="school-payment">
          <h2 id="school-payment">Pagamento</h2>
          <div className="form-grid">
            <Field
              label="Valor combinado por mês"
              hint="Deixe em branco se o valor muda todo mês."
            >
              <MoneyInput
                name="monthlyFee"
                {...(current && current.monthlyFeeCents > 0
                  ? { defaultCents: current.monthlyFeeCents }
                  : {})}
              />
            </Field>
            <Field
              label="Dia do pagamento"
              hint="Dia do mês em que a escola paga."
            >
              <NumberStepper
                label="dia do pagamento"
                name="paymentDay"
                min={1}
                max={31}
                required
                defaultValue={current?.paymentDay ?? 10}
              />
            </Field>
            <Field
              label="Início da parceria"
              hint="O pagamento passa a ser esperado a partir deste mês."
            >
              <DateInput
                name="startDate"
                required
                defaultValue={current?.startDate ?? todayIso()}
              />
            </Field>
            <div className="span-2">
              <Checkbox
                name="needsInvoice"
                label="Precisa de nota fiscal"
                description="Os valores recebidos entram na lista de notas a emitir."
                defaultChecked={current?.needsInvoice ?? false}
              />
            </div>
          </div>
        </section>

        <section className="card" aria-labelledby="school-company">
          <h2 id="school-company">Dados da empresa</h2>
          <div className="form-grid">
            <Field label="CNPJ" hint="Opcional. Digite só os números.">
              <CnpjInput defaultValue={current?.cnpj ?? ''} />
            </Field>
            <div className="span-2">
              <Field label="Endereço" hint="Opcional.">
                <TextInput
                  name="address"
                  autoComplete="off"
                  defaultValue={current?.address}
                />
              </Field>
            </div>
            <div className="span-2">
              <Field label="Observações">
                <TextArea name="notes" defaultValue={current?.notes} />
              </Field>
            </div>
            {current && (
              <div className="span-2">
                <ChoiceGroup
                  legend="Situação"
                  name="status"
                  options={[
                    { value: 'active', label: 'Ativa' },
                    { value: 'inactive', label: 'Inativa' },
                  ]}
                  defaultValue={current.status}
                />
              </div>
            )}
          </div>
        </section>

        <div className="form-actions">
          <ActionButton type="submit" icon="check">
            Salvar escola
          </ActionButton>
          <Button onClick={() => navigate(back)}>Cancelar</Button>
          {current && (
            <span className="form-actions__end">
              <Button
                variant="text"
                icon="trash"
                onClick={() => setConfirmDelete(true)}
              >
                Excluir escola
              </Button>
            </span>
          )}
        </div>
      </Form>
      {current && confirmDelete && (
        <ConfirmDialog
          title={`Excluir ${current.name}?`}
          confirmLabel="Excluir escola"
          onConfirm={() => remove(current)}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>
            O cadastro e {paymentCount}{' '}
            {paymentCount === 1
              ? 'recebimento registrado'
              : 'recebimentos registrados'}{' '}
            serão apagados deste aparelho.
          </p>
          <p>
            Para só parar de acompanhar os pagamentos, prefira marcar a escola
            como inativa. Se houver dúvida, faça um backup antes.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}

/** CNPJ formatado enquanto digita (`12345678000195` → `12.345.678/0001-95`). */
function CnpjInput({ defaultValue }: { defaultValue: string }) {
  const [value, setValue] = useState(() => formatCnpj(defaultValue));
  return (
    <TextInput
      name="cnpj"
      inputMode="numeric"
      autoComplete="off"
      placeholder="00.000.000/0000-00"
      value={value}
      onChange={(event) => setValue(formatCnpj(event.target.value))}
    />
  );
}

/** Escola inexistente (link antigo ou escola excluída). */
export function SchoolNotFound() {
  return (
    <>
      <PageHeader title="Escola não encontrada" />
      <section className="card">
        <EmptyState
          icon="school"
          title="Esta escola não existe neste aparelho"
          action={
            <AppLink
              to={{ name: 'schools' }}
              className="button button--secondary"
            >
              Ver escolas
            </AppLink>
          }
        >
          Ela pode ter sido excluída ou o link pode estar incompleto.
        </EmptyState>
      </section>
    </>
  );
}
