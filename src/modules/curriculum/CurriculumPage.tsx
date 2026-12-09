import { useState } from 'react';
import type { AppData } from '../../app/appState';
import {
  addCurriculumLessons,
  deleteCurriculumLesson,
  updateCurriculumLesson,
} from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { EmptyState } from '../../shared/components/EmptyState';
import { Modal } from '../../shared/components/Modal';
import { Notice } from '../../shared/components/Notice';
import { NumberStepper } from '../../shared/components/NumberStepper';
import { PageHeader } from '../../shared/components/PageHeader';
import { TextArea } from '../../shared/components/TextArea';
import { TextInput } from '../../shared/components/TextInput';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import {
  FieldError,
  readInteger,
  readRequiredText,
} from '../../shared/forms/formReaders';
import { isTaught } from '../lessons/model';
import { groupByMaterial, type CurriculumLesson } from './model';

const SAVE_ERROR =
  'Não foi possível salvar. Os dados anteriores foram preservados; tente de novo.';

/** Catálogo de lições do material, agrupado por material. */
export function CurriculumPage({
  data,
  commit,
}: {
  data: AppData;
  commit: Commit;
}) {
  const [formKey, setFormKey] = useState(0);
  const [message, setMessage] = useState<string | null>(null);
  const [editing, setEditing] = useState<CurriculumLesson | null>(null);
  const [removing, setRemoving] = useState<CurriculumLesson | null>(null);
  const groups = groupByMaterial(data.curriculum);

  /** Quantos alunos já fizeram cada lição. */
  const studentsByLesson = new Map<string, Set<string>>();
  for (const report of data.reports)
    if (isTaught(report))
      for (const id of report.curriculumIds)
        studentsByLesson.set(
          id,
          (studentsByLesson.get(id) ?? new Set()).add(report.studentId),
        );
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
      addCurriculumLessons(state, material, titles),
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
    if (saved) setMessage(`Lição “${lesson.title}” excluída do catálogo.`);
  }

  return (
    <>
      <PageHeader
        title="Lições"
        description="Catálogo do material usado nas aulas. Marque as lições no relatório de cada aula para ver o progresso de cada aluno."
      />
      <div className="stack">
        {message && (
          <Notice tone="success" live>
            {message}
          </Notice>
        )}
        <section className="card" aria-labelledby="curriculum-add">
          <h2 id="curriculum-add">Adicionar lições</h2>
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
            <EmptyState icon="book" title="Catálogo vazio">
              Adicione o material e suas lições acima. Exemplo: material “Book
              1” com as lições “Unit 1: Greetings” e “Unit 2: Family”.
            </EmptyState>
          </section>
        ) : (
          groups.map((group) => {
            const headingId = `catalog-${group.lessons[0]!.id}`;
            return (
              <section
                key={group.material}
                className="card"
                aria-labelledby={headingId}
              >
                <div className="card__header">
                  <h2 id={headingId}>{group.material}</h2>
                  <Badge tone="primary">
                    {`${group.lessons.length} ${group.lessons.length === 1 ? 'lição' : 'lições'}`}
                  </Badge>
                </div>
                <ol className="list">
                  {group.lessons.map((lesson) => {
                    const students = studentsByLesson.get(lesson.id)?.size ?? 0;
                    return (
                      <li key={lesson.id} className="list-row">
                        <span className="lesson-item__mark tone-neutral">
                          {lesson.order}
                        </span>
                        <span className="list-row__main">
                          <span className="list-row__title">
                            {lesson.title}
                          </span>
                          <span className="list-row__meta">
                            {students === 0
                              ? 'Nenhum aluno fez ainda'
                              : `Feita por ${students} ${students === 1 ? 'aluno' : 'alunos'}`}
                          </span>
                        </span>
                        <span className="list-row__side">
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
      </div>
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
            A lição sai do catálogo
            {reportsCiting(removing.id) > 0 &&
              ` e deixa de aparecer nos ${reportsCiting(removing.id)} relatórios de aula em que foi marcada`}
            . Os relatórios continuam salvos.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
