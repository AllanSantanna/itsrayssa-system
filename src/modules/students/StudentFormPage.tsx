import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { deleteStudent, saveStudent } from '../../app/commands';
import { useNavigation } from '../../app/navigation';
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
import { isCompletePhone } from '../../shared/phone/phone';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import {
  FieldError,
  readCents,
  readDate,
  readInteger,
  readOptionalUrl,
  readRequiredText,
  readText,
} from '../../shared/forms/formReaders';
import { newId } from '../../shared/validation';
import { ContractImport } from './contract/ContractImport';
import type { ContractDraft } from './contract/parseContract';
import { MAX_CONTRACT_MONTHS, type Student } from './model';

type ContractChoice = 'with' | 'without';

const contractOptions: readonly { value: ContractChoice; label: string }[] = [
  { value: 'with', label: 'Com contrato' },
  { value: 'without', label: 'Sem contrato' },
];

const SAVE_ERROR =
  'Não foi possível salvar. Os dados anteriores foram preservados; tente de novo.';

/** Cadastro e edição do aluno. */
export function StudentFormPage({
  data,
  commit,
  studentId,
}: {
  data: AppData;
  commit: Commit;
  studentId: string | null;
}) {
  const { navigate } = useNavigation();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draft, setDraft] = useState<ContractDraft>({});
  const [formKey, setFormKey] = useState(0);
  const current =
    studentId === null
      ? null
      : (data.students.find((student) => student.id === studentId) ?? null);
  const [contract, setContract] = useState<ContractChoice>(
    current?.hasContract === false ? 'without' : 'with',
  );
  /** Sem contrato: a professora escolhe se o aluno paga mensalidade. */
  const [chargesMonthly, setChargesMonthly] = useState(
    current?.chargesMonthly ?? false,
  );

  if (studentId !== null && current === null) return <StudentNotFound />;

  /** Valores iniciais: o cadastro atual ou o que veio do contrato importado. */
  const initial: ContractDraft = current ?? draft;

  const back = current
    ? { name: 'student' as const, id: current.id, tab: 'resumo' as const }
    : { name: 'students' as const };

  async function submit(form: FormData) {
    const hasContract = contract === 'with';
    const charges = !hasContract && chargesMonthly;
    const email = readText(form, 'email');
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      throw new FieldError(
        'email',
        'Confira o e-mail (ex.: nome@exemplo.com).',
      );
    const phone = readText(form, 'phone');
    if (phone && !isCompletePhone(phone))
      throw new FieldError(
        'phone',
        'Confira o telefone: informe o DDD e o número, ex.: (11) 91234-5678.',
      );
    const birthday = readText(form, 'birthday');
    if (birthday) readDate(form, 'birthday', 'a data de aniversário');
    const student: Student = {
      id: current?.id ?? newId(),
      name: readRequiredText(form, 'name', 'o nome do aluno'),
      phone,
      email,
      birthday: birthday || null,
      ...(hasContract
        ? {
            contractStart: readDate(
              form,
              'contractStart',
              'o início do contrato',
            ),
            contractMonths: readInteger(form, 'contractMonths', 'a duração', {
              min: 1,
              max: MAX_CONTRACT_MONTHS,
            }),
          }
        : // Sem contrato: os dados de contrato anteriores ficam guardados.
          {
            contractStart: current?.contractStart ?? todayIso(),
            contractMonths: current?.contractMonths ?? 6,
          }),
      billingStart: charges
        ? readDate(form, 'billingStart', 'o início das mensalidades')
        : (current?.billingStart ?? todayIso()),
      ...(hasContract || charges
        ? {
            monthlyFeeCents: readCents(
              form,
              'monthlyFee',
              'o valor da mensalidade',
            ),
            paymentDay: readInteger(form, 'paymentDay', 'o dia do pagamento', {
              min: 1,
              max: 31,
            }),
            needsInvoice: form.get('needsInvoice') === 'on',
          }
        : // Sem mensalidade: valor, dia e NF anteriores ficam guardados.
          {
            paymentDay: current?.paymentDay ?? 10,
            monthlyFeeCents: current?.monthlyFeeCents ?? 0,
            needsInvoice: current?.needsInvoice ?? false,
          }),
      hasContract,
      chargesMonthly: hasContract
        ? (current?.chargesMonthly ?? false)
        : chargesMonthly,
      lessonIds: current?.lessonIds ?? [],
      notebookUrl: readOptionalUrl(form, 'notebookUrl'),
      notes: readText(form, 'notes'),
      status: form.get('status') === 'inactive' ? 'inactive' : 'active',
      renewal: current?.renewal ?? null,
      createdAt: current?.createdAt ?? new Date().toISOString(),
    };
    const saved = await commit((state) => saveStudent(state, student));
    if (!saved) return SAVE_ERROR;
    navigate(
      { name: 'student', id: student.id, tab: 'resumo' },
      {
        replace: true,
        flash: current ? 'Dados do aluno atualizados.' : 'Aluno cadastrado.',
      },
    );
  }

  async function remove(student: Student) {
    const saved = await commit((state) => deleteStudent(state, student.id));
    setConfirmDelete(false);
    if (saved)
      navigate(
        { name: 'students' },
        { replace: true, flash: `${student.name} foi excluído.` },
      );
  }

  const lessonCount = current
    ? data.reports.filter((report) => report.studentId === current.id).length
    : 0;
  const paymentCount = current
    ? data.payments.filter((payment) => payment.studentId === current.id).length
    : 0;

  /** Valor, vencimento e NF: com contrato e sem contrato com mensalidade. */
  const paymentFields = (
    <>
      <Field label="Valor da mensalidade">
        <MoneyInput
          name="monthlyFee"
          required
          {...(initial.monthlyFeeCents === undefined
            ? {}
            : { defaultCents: initial.monthlyFeeCents })}
        />
      </Field>
      <Field label="Dia do pagamento" hint="Dia do mês em que vence.">
        <NumberStepper
          label="dia do pagamento"
          name="paymentDay"
          min={1}
          max={31}
          required
          defaultValue={initial.paymentDay ?? 10}
        />
      </Field>
      <div className="span-2">
        <Checkbox
          name="needsInvoice"
          label="Precisa de nota fiscal"
          description="As mensalidades pagas entram na lista de notas a emitir."
          defaultChecked={current?.needsInvoice ?? false}
        />
      </div>
    </>
  );

  return (
    <div className="page-narrow">
      <PageHeader
        title={current ? 'Editar aluno' : 'Novo aluno'}
        description={current?.name}
        back={
          <AppLink to={back} className="back-link">
            <Icon name="arrowLeft" size={16} />
            {current ? current.name : 'Alunos'}
          </AppLink>
        }
      />
      <div className="stack">
        {!current && (
          <ContractImport
            onImport={(imported) => {
              setDraft(imported);
              setContract('with');
              // Recria o formulário com os valores do contrato.
              setFormKey((key) => key + 1);
            }}
          />
        )}
        <Form
          key={formKey}
          label={current ? 'Editar aluno' : 'Novo aluno'}
          onSubmit={submit}
        >
          <section className="card" aria-labelledby="student-contact">
            <h2 id="student-contact">Dados pessoais</h2>
            <div className="form-grid">
              <div className="span-2">
                <Field label="Nome do aluno">
                  <TextInput
                    name="name"
                    autoComplete="off"
                    required
                    defaultValue={initial.name}
                  />
                </Field>
              </div>
              <Field label="Telefone ou WhatsApp" hint="Com DDD.">
                <PhoneInput name="phone" defaultValue={initial.phone ?? ''} />
              </Field>
              <Field label="E-mail">
                <TextInput
                  type="email"
                  name="email"
                  autoComplete="off"
                  defaultValue={initial.email}
                />
              </Field>
              <Field label="Data de aniversário" hint="Opcional.">
                <DateInput
                  name="birthday"
                  defaultValue={initial.birthday ?? ''}
                  max={todayIso()}
                />
              </Field>
            </div>
          </section>

          <section className="card" aria-labelledby="student-contract">
            <h2 id="student-contract">Contrato e pagamento</h2>
            <ChoiceGroup
              legend="Contrato"
              name="contract"
              options={contractOptions}
              value={contract}
              onChange={setContract}
            />
            {contract === 'with' ? (
              <div className="form-grid">
                <Field label="Início do contrato">
                  <DateInput
                    name="contractStart"
                    required
                    defaultValue={initial.contractStart ?? todayIso()}
                  />
                </Field>
                <Field label="Duração do contrato (meses)">
                  <NumberStepper
                    label="duração do contrato"
                    name="contractMonths"
                    min={1}
                    max={MAX_CONTRACT_MONTHS}
                    required
                    defaultValue={initial.contractMonths ?? 6}
                  />
                </Field>
                {paymentFields}
              </div>
            ) : (
              <>
                <Checkbox
                  name="chargesMonthly"
                  label="Gera mensalidade"
                  description="Marque se o aluno paga todo mês mesmo sem contrato."
                  checked={chargesMonthly}
                  onChange={setChargesMonthly}
                />
                {chargesMonthly ? (
                  <div className="form-grid">
                    <Field
                      label="Início das mensalidades"
                      hint="A primeira mensalidade é a deste mês."
                    >
                      <DateInput
                        name="billingStart"
                        required
                        defaultValue={
                          current?.hasContract === false
                            ? current.billingStart
                            : todayIso()
                        }
                      />
                    </Field>
                    {paymentFields}
                  </div>
                ) : (
                  <p className="text-muted">
                    Aluno sem mensalidade. Ele aparece para registrar aulas e
                    acompanhar lições normalmente.
                  </p>
                )}
              </>
            )}
          </section>

          <section className="card" aria-labelledby="student-extra">
            <h2 id="student-extra">Aulas</h2>
            <div className="form-grid">
              <div className="span-2">
                <Field
                  label="Link do caderno online"
                  hint="Aparece já preenchido em cada relatório de aula."
                >
                  <TextInput
                    type="url"
                    name="notebookUrl"
                    placeholder="https://"
                    autoComplete="off"
                    defaultValue={current?.notebookUrl}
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
                      { value: 'active', label: 'Ativo' },
                      { value: 'inactive', label: 'Inativo' },
                    ]}
                    defaultValue={current.status}
                  />
                </div>
              )}
            </div>
          </section>

          <div className="form-actions">
            <ActionButton type="submit" icon="check">
              Salvar aluno
            </ActionButton>
            <Button onClick={() => navigate(back)}>Cancelar</Button>
            {current && (
              <span className="form-actions__end">
                <Button
                  variant="text"
                  icon="trash"
                  onClick={() => setConfirmDelete(true)}
                >
                  Excluir aluno
                </Button>
              </span>
            )}
          </div>
        </Form>
      </div>
      {current && confirmDelete && (
        <ConfirmDialog
          title={`Excluir ${current.name}?`}
          confirmLabel="Excluir aluno"
          onConfirm={() => remove(current)}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>
            O cadastro, {lessonCount}{' '}
            {lessonCount === 1 ? 'relatório de aula' : 'relatórios de aula'} e{' '}
            {paymentCount}{' '}
            {paymentCount === 1
              ? 'pagamento registrado'
              : 'pagamentos registrados'}{' '}
            serão apagados deste aparelho.
          </p>
          <p>
            Para só parar de cobrar, prefira marcar o aluno como inativo. Se
            houver dúvida, faça um backup antes.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}

/** Aluno inexistente (link antigo ou aluno excluído). */
export function StudentNotFound() {
  return (
    <>
      <PageHeader title="Aluno não encontrado" />
      <section className="card">
        <EmptyState
          icon="users"
          title="Este aluno não existe neste aparelho"
          action={
            <AppLink
              to={{ name: 'students' }}
              className="button button--secondary"
            >
              Ver alunos
            </AppLink>
          }
        >
          Ele pode ter sido excluído ou o link pode estar incompleto.
        </EmptyState>
      </section>
    </>
  );
}
