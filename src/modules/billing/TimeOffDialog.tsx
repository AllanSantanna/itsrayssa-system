import { saveTimeOff } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Button } from '../../shared/components/Button';
import { DateInput } from '../../shared/components/DateInput';
import { Modal } from '../../shared/components/Modal';
import { TextInput } from '../../shared/components/TextInput';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import { FieldError, readDate, readText } from '../../shared/forms/formReaders';
import { newId } from '../../shared/validation';
import { overlappingTimeOff, timeOffRange, type TimeOff } from './timeOff';

const SAVE_ERROR = 'Não foi possível salvar. Tente de novo.';

/** Marca (ou corrige) um período de férias da professora. */
export function TimeOffDialog({
  period,
  start,
  periods,
  commit,
  onClose,
}: {
  /** `null`: novo período. */
  period: TimeOff | null;
  /** Primeiro dia sugerido num período novo (ex.: o dia escolhido). */
  start: string;
  periods: readonly TimeOff[];
  commit: Commit;
  onClose: (message: string | null) => void;
}) {
  async function submit(form: FormData) {
    const record: TimeOff = {
      id: period?.id ?? newId(),
      start: readDate(form, 'start', 'o primeiro dia de férias'),
      end: readDate(form, 'end', 'o último dia de férias'),
      description: readText(form, 'description'),
    };
    if (record.end < record.start)
      throw new FieldError(
        'end',
        'O último dia precisa ser igual ou depois do primeiro.',
      );
    const clash = overlappingTimeOff(periods, record);
    if (clash)
      throw new FieldError(
        'end',
        `Já há férias marcadas de ${timeOffRange(clash)}. Edite esse período ou escolha outras datas.`,
      );
    const saved = await commit((state) => saveTimeOff(state, record));
    if (!saved) return SAVE_ERROR;
    onClose(
      `Férias de ${timeOffRange(record)} ${period ? 'atualizadas' : 'marcadas'} no calendário.`,
    );
  }

  const title = period ? 'Editar férias' : 'Marcar férias';
  return (
    <Modal title={title} onClose={() => onClose(null)}>
      <p className="text-muted dialog__lead">
        Só marca o período no calendário: as mensalidades continuam iguais.
      </p>
      <Form label={title} onSubmit={submit}>
        <Field label="Primeiro dia">
          <DateInput
            name="start"
            required
            defaultValue={period?.start ?? start}
          />
        </Field>
        <Field label="Último dia">
          <DateInput name="end" required defaultValue={period?.end ?? start} />
        </Field>
        <Field label="Descrição" hint="Opcional. Ex.: viagem de fim de ano.">
          <TextInput
            name="description"
            autoComplete="off"
            defaultValue={period?.description}
          />
        </Field>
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
