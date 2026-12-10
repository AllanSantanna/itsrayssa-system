import { useState } from 'react';
import {
  renewContract,
  setRenewal,
  setStudentStatus,
} from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Modal } from '../../shared/components/Modal';
import { NumberStepper } from '../../shared/components/NumberStepper';
import { addDays, addMonths, formatDate } from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import { readInteger } from '../../shared/forms/formReaders';
import {
  contractEnd,
  MAX_CONTRACT_MONTHS,
  renewalOf,
  type RenewalChoice,
  type Student,
} from './model';
import { monthsLabel } from './presentation';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

/**
 * Pergunta e ações de renovação de um contrato que está terminando:
 * responder se vai renovar, lançar a renovação ou marcar o aluno como
 * inativo. `onDone` recebe a confirmação para a tela mostrar.
 */
export function RenewalActions({
  student,
  commit,
  onDone,
}: {
  student: Student;
  commit: Commit;
  onDone: (message: string) => void;
}) {
  const [renewing, setRenewing] = useState(false);
  const choice = renewalOf(student);

  async function answer(next: RenewalChoice | null) {
    const saved = await commit((state) => setRenewal(state, student.id, next));
    if (!saved) return;
    onDone(
      next === 'renew'
        ? `${student.name} vai renovar. Lance a renovação quando o novo contrato for assinado.`
        : next === 'leave'
          ? `${student.name} não vai renovar. O contrato termina em ${formatDate(contractEnd(student))}.`
          : `Resposta sobre a renovação de ${student.name} apagada.`,
    );
  }

  async function deactivate() {
    const saved = await commit((state) =>
      setStudentStatus(state, student.id, 'inactive'),
    );
    if (saved)
      onDone(`${student.name} agora está inativo e não gera mensalidades.`);
  }

  return (
    <>
      {choice === null ? (
        <span
          className="renewal"
          role="group"
          aria-label={`Renovação: ${student.name}`}
        >
          <span className="renewal__question">Vai renovar?</span>
          <Button
            icon="check"
            aria-label={`Vai renovar: ${student.name}`}
            onClick={() => void answer('renew')}
          >
            Vai renovar
          </Button>
          <Button
            aria-label={`Não vai renovar: ${student.name}`}
            onClick={() => void answer('leave')}
          >
            Não vai renovar
          </Button>
        </span>
      ) : (
        <span
          className="renewal"
          role="group"
          aria-label={`Renovação: ${student.name}`}
        >
          {choice === 'renew' ? (
            <>
              <Badge tone="success" icon="check">
                Vai renovar
              </Badge>
              <Button
                icon="plus"
                aria-label={`Lançar renovação: ${student.name}`}
                onClick={() => setRenewing(true)}
              >
                Lançar renovação
              </Button>
            </>
          ) : (
            <>
              <Badge tone="neutral">Não vai renovar</Badge>
              {student.status === 'active' && (
                <Button
                  aria-label={`Marcar como inativo: ${student.name}`}
                  onClick={() => void deactivate()}
                >
                  Marcar como inativo
                </Button>
              )}
            </>
          )}
          <Button
            variant="text"
            aria-label={`Mudar resposta sobre a renovação: ${student.name}`}
            onClick={() => void answer(null)}
          >
            Mudar resposta
          </Button>
        </span>
      )}
      {renewing && (
        <RenewDialog
          student={student}
          commit={commit}
          onClose={(message) => {
            setRenewing(false);
            if (message) onDone(message);
          }}
        />
      )}
    </>
  );
}

/** Estende o contrato por mais alguns meses, mantendo o início. */
function RenewDialog({
  student,
  commit,
  onClose,
}: {
  student: Student;
  commit: Commit;
  onClose: (message: string | null) => void;
}) {
  const available = MAX_CONTRACT_MONTHS - student.contractMonths;
  const [months, setMonths] = useState(String(Math.min(6, available)));
  const added = Number(months);
  const validPreview = /^\d+$/.test(months) && added >= 1 && added <= available;
  const newEnd = (count: number) =>
    addDays(
      addMonths(student.contractStart, student.contractMonths + count),
      -1,
    );

  async function submit(form: FormData) {
    const count = readInteger(form, 'months', 'os meses de renovação', {
      min: 1,
      max: available,
    });
    const saved = await commit((state) =>
      renewContract(state, student.id, count),
    );
    if (!saved) return SAVE_ERROR;
    onClose(
      `Contrato de ${student.name} renovado por ${monthsLabel(count)}, até ${formatDate(newEnd(count))}.`,
    );
  }

  return (
    <Modal title="Lançar renovação" onClose={() => onClose(null)}>
      <p className="text-muted dialog__lead">
        {student.name}, contrato atual até {formatDate(contractEnd(student))}.
      </p>
      {available < 1 ? (
        <>
          <p>
            O contrato já tem o máximo de {monthsLabel(MAX_CONTRACT_MONTHS)}.
            Para continuar, edite o aluno e comece um contrato novo.
          </p>
          <div className="form-actions">
            <Button onClick={() => onClose(null)}>Fechar</Button>
          </div>
        </>
      ) : (
        <Form label="Lançar renovação" onSubmit={submit}>
          <Field
            label="Renovar por quantos meses?"
            hint={
              validPreview
                ? `O contrato passa a terminar em ${formatDate(newEnd(added))}.`
                : `De 1 a ${available}.`
            }
          >
            <NumberStepper
              label="meses de renovação"
              name="months"
              min={1}
              max={available}
              required
              value={months}
              onChange={setMonths}
            />
          </Field>
          <div className="form-actions">
            <ActionButton type="submit" icon="check">
              Renovar
            </ActionButton>
            <Button onClick={() => onClose(null)}>Cancelar</Button>
          </div>
        </Form>
      )}
    </Modal>
  );
}
