import { useState } from 'react';
import type { AppData } from '../../app/appState';
import {
  addCurriculumLessons,
  deleteCurriculumLesson,
  updateCurriculumLesson,
} from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import type { Student } from '../students/model';
import { ActionButton } from '../../shared/components/ActionButton';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { Modal } from '../../shared/components/Modal';
import { Notice } from '../../shared/components/Notice';
import { NumberStepper } from '../../shared/components/NumberStepper';
import { ProgressBar } from '../../shared/components/ProgressBar';
import { TextArea } from '../../shared/components/TextArea';
import { TextInput } from '../../shared/components/TextInput';
import { formatDate } from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import {
  FieldError,
  readInteger,
  readRequiredText,
} from '../../shared/forms/formReaders';
import { lessonsDone, lessonsOfStudent, type CurriculumLesson } from './model';

const SAVE_ERROR =
  'Não foi possível salvar. Os dados anteriores foram preservados; tente de novo.';

/**
 * Aba Lições da ficha: as lições do aluno (cada aluno tem as próprias),
 * agrupadas por material, com o progresso; cadastro, edição e exclusão.
 */
export function StudentLessons({
  data,
  commit,
  student,
}: {
  data: AppData;
  commit: Commit;
  student: Student;
}) {
  const [formKey, setFormKey] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<CurriculumLesson | null>(null);
  const [removing, setRemoving] = useState<CurriculumLesson | null>(null);
  const groups = lessonsOfStudent(data.curriculum, student.id);
  const done = lessonsDone(data.reports, student.id);
  const reportsCiting = (lessonId: string) =>
    data.reports.filter((report) => report.curriculumIds.includes(lessonId))
      .length;

  async function add(form: FormData) {
    const material = readRequiredText(form, 'material', 'o material');
    const titles = readRequiredText(form, 'titles', 'as lições')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (titles.length === 0)
      throw new FieldError('titles', 'Preencha pelo menos uma lição.');
    const saved = await commit((state) =>
      addCurriculumLessons(state, student.id, material, titles),
    );
    if (!saved) return SAVE_ERROR;
    setMessage(
      `${titles.length} ${titles.length === 1 ? 'lição adicionada' : 'lições adicionadas'} em ${material}.`,
    );
    setFormKey((key) => key + 1);
  }

  async function update(lesson: CurriculumLesson, form: FormData) {
    const changed: CurriculumLesson = {
      ...lesson,
      material: readRequiredText(form, 'material', 'o material'),
      title: readRequiredText(form, 'title', 'o nome da lição'),
      order: readInteger(form, 'order', 'a posição', { min: 1, max: 100_000 }),
    };
    const saved = await commit((state) =>
      updateCurriculumLesson(state, changed),
    );
    if (!saved) return SAVE_ERROR;
    setEditing(null);
    setMessage(`Lição “${changed.title}” atualizada.`);
  }

  async function remove(lesson: CurriculumLesson) {
    const saved = await commit((state) =>
      deleteCurriculumLesson(state, lesson.id),
    );
    setRemoving(null);
    if (saved) setMessage(`Lição “${lesson.title}” excluída.`);
  }

  return (
    <div className="stack">
      {message && (
        <Notice tone="success" live>
          {message}
        </Notice>
      )}
      <section className="card" aria-labelledby="student-lessons-add">
        <h2 id="student-lessons-add">Adicionar lições</h2>
        <Form key={formKey} label="Adicionar lições" onSubmit={add}>
          <div className="form-grid">
            <Field
              label="Material"
              hint={
                groups.length === 0
                  ? 'Ex.: Book 1, Conversation, Business.'
                  : `Para acrescentar a um material existente, use o mesmo nome: ${groups.map((group) => group.material).join(', ')}.`
              }
            >
              <TextInput name="material" autoComplete="off" required />
            </Field>
            <div className="span-2">
              <Field
                label="Lições"
                hint="Uma por linha, na ordem do material. Entram no fim do material."
              >
                <TextArea name="titles" rows={5} required />
              </Field>
            </div>
          </div>
          <div className="form-actions">
            <ActionButton type="submit" icon="plus">
              Adicionar
            </ActionButton>
          </div>
        </Form>
      </section>

      {groups.length === 0 ? (
        <section className="card">
          <EmptyState icon="book" title="Nenhuma lição ainda">
            Adicione acima o material e as lições de {student.name}. Elas
            aparecem no relatório de aula para marcar o que foi feito.
          </EmptyState>
        </section>
      ) : (
        groups.map((group) => {
          const count = group.lessons.filter((lesson) =>
            done.has(lesson.id),
          ).length;
          const nextLesson = group.lessons.find(
            (lesson) => !done.has(lesson.id),
          );
          const headingId = `material-${group.lessons[0]!.id}`;
          return (
            <section
              key={group.material}
              className="card"
              aria-labelledby={headingId}
            >
              <div className="card__header">
                <h2 id={headingId}>{group.material}</h2>
                <span className="text-muted">
                  {count} de {group.lessons.length}{' '}
                  {group.lessons.length === 1 ? 'lição' : 'lições'}
                </span>
              </div>
              <ProgressBar
                label={`Progresso em ${group.material}`}
                value={count}
                max={group.lessons.length}
              />
              <ol className="list">
                {group.lessons.map((lesson) => {
                  const dates = done.get(lesson.id);
                  return (
                    <li key={lesson.id} className="lesson-item">
                      <span
                        className={`lesson-item__mark tone-${dates ? 'success' : 'neutral'}`}
                      >
                        <Icon name={dates ? 'check' : 'circle'} size={14} />
                      </span>
                      <span className="list-row__main">
                        <span className="lesson-item__title">
                          {lesson.title}
                        </span>
                        <span className="list-row__meta">
                          {dates
                            ? `Feita em ${dates.map(formatDate).join(', ')}`
                            : 'Ainda não feita'}
                        </span>
                      </span>
                      <span className="list-row__side">
                        {lesson === nextLesson && (
                          <Badge tone="primary">Próxima</Badge>
                        )}
                        <Button
                          variant="text"
                          icon="edit"
                          aria-label={`Editar ${lesson.title}`}
                          onClick={() => setEditing(lesson)}
                        >
                          <span className="hide-small">Editar</span>
                        </Button>
                        <Button
                          variant="text"
                          icon="trash"
                          aria-label={`Excluir ${lesson.title}`}
                          onClick={() => setRemoving(lesson)}
                        >
                          <span className="hide-small">Excluir</span>
                        </Button>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })
      )}

      {editing && (
        <Modal title="Editar lição" onClose={() => setEditing(null)}>
          <Form label="Editar lição" onSubmit={(form) => update(editing, form)}>
            <Field label="Nome da lição">
              <TextInput name="title" required defaultValue={editing.title} />
            </Field>
            <Field label="Material">
              <TextInput
                name="material"
                required
                defaultValue={editing.material}
              />
            </Field>
            <Field label="Posição no material">
              <NumberStepper
                label="posição"
                name="order"
                min={1}
                max={100_000}
                defaultValue={editing.order}
              />
            </Field>
            <div className="form-actions">
              <ActionButton type="submit" icon="check">
                Salvar
              </ActionButton>
              <Button onClick={() => setEditing(null)}>Cancelar</Button>
            </div>
          </Form>
        </Modal>
      )}
      {removing && (
        <ConfirmDialog
          title={`Excluir “${removing.title}”?`}
          confirmLabel="Excluir lição"
          onConfirm={() => remove(removing)}
          onCancel={() => setRemoving(null)}
        >
          <p>
            A lição sai das lições de {student.name}
            {reportsCiting(removing.id) > 0 &&
              ` e deixa de aparecer nos ${reportsCiting(removing.id)} relatórios de aula em que foi marcada`}
            . Os relatórios continuam salvos.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}
