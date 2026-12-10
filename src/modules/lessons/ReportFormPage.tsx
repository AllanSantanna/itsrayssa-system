import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { deleteReport, saveReport } from '../../app/commands';
import { useNavigation } from '../../app/navigation';
import type { Route } from '../../app/routes';
import type { Commit } from '../../app/useAppState';
import {
  groupByMaterial,
  lessonsDone,
  lessonsForStudent,
} from '../curriculum/model';
import type { Student } from '../students/model';
import { ActionButton } from '../../shared/components/ActionButton';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { DateInput } from '../../shared/components/DateInput';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { PageHeader } from '../../shared/components/PageHeader';
import { SelectInput } from '../../shared/components/SelectInput';
import { TextArea } from '../../shared/components/TextArea';
import { TextInput } from '../../shared/components/TextInput';
import { formatDate, todayIso } from '../../shared/dates/civilDate';
import { Field } from '../../shared/forms/Field';
import { Form } from '../../shared/forms/Form';
import {
  FieldError,
  readDate,
  readOptionalUrl,
  readRequiredText,
  readText,
} from '../../shared/forms/formReaders';
import { isOneOf, newId } from '../../shared/validation';
import {
  HOMEWORK_STATUSES,
  homeworkStatusLabels,
  LESSON_TYPES,
  lessonTypeLabels,
  PERFORMANCES,
  performanceLabels,
  PORTUGUESE_USES,
  portugueseUseLabels,
  type LessonReport,
  type LessonType,
} from './model';

const SAVE_ERROR =
  'Não foi possível salvar. Os dados anteriores foram preservados; tente de novo.';

const options = <Value extends string>(
  values: readonly Value[],
  labels: Record<Value, string>,
) => values.map((value) => ({ value, label: labels[value] }));

function readChoice<Value extends string>(
  data: FormData,
  name: string,
  values: readonly Value[],
): Value | null {
  const value = data.get(name);
  return isOneOf(value, values) ? value : null;
}

/** Registro e edição do relatório de uma aula. */
export function ReportFormPage({
  data,
  commit,
  studentId,
  reportId,
}: {
  data: AppData;
  commit: Commit;
  /** `null`: a professora escolhe o aluno no formulário. */
  studentId: string | null;
  reportId: string | null;
}) {
  const { navigate } = useNavigation();
  const current =
    reportId === null
      ? null
      : (data.reports.find(
          (report) => report.id === reportId && report.studentId === studentId,
        ) ?? null);
  const [chosenId, setChosenId] = useState(studentId ?? '');
  const [type, setType] = useState<LessonType>(current?.type ?? 'regular');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const student = data.students.find((item) => item.id === chosenId) ?? null;

  if (
    (reportId !== null && current === null) ||
    (studentId !== null && student === null)
  )
    return (
      <>
        <PageHeader title="Aula não encontrada" />
        <section className="card">
          <EmptyState
            icon="file"
            title="Este relatório não existe neste aparelho"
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

  const back: Route = student
    ? { name: 'student', id: student.id, tab: 'aulas' }
    : { name: 'home' };
  const done = student
    ? lessonsDone(
        data.reports.filter((report) => report.id !== current?.id),
        student.id,
      )
    : new Map<string, string[]>();
  const groups = groupByMaterial(data.curriculum);
  const selectable = data.students
    .filter((item) => item.status === 'active' || item.id === chosenId)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((item) => ({ value: item.id, label: item.name }));

  async function submit(form: FormData) {
    if (!student)
      throw new FieldError('studentId', 'Escolha o aluno desta aula.');
    const lessonType = readChoice(form, 'type', LESSON_TYPES) ?? 'regular';
    const date = readDate(form, 'date', 'a data da aula');
    const cancelled = lessonType === 'cancelled';
    const report: LessonReport = {
      id: current?.id ?? newId(),
      studentId: student.id,
      date,
      type: lessonType,
      topics: cancelled
        ? ''
        : readRequiredText(form, 'topics', 'o que foi visto na aula'),
      performance: cancelled
        ? null
        : readChoice(form, 'performance', PERFORMANCES),
      portugueseUse: cancelled
        ? null
        : readChoice(form, 'portugueseUse', PORTUGUESE_USES),
      homeworkAssigned: cancelled ? '' : readText(form, 'homeworkAssigned'),
      homeworkStatus: cancelled
        ? null
        : readChoice(form, 'homeworkStatus', HOMEWORK_STATUSES),
      notebookUrl: cancelled ? '' : readOptionalUrl(form, 'notebookUrl'),
      notes: readText(form, cancelled ? 'reason' : 'notes'),
      curriculumIds: cancelled
        ? []
        : form
            .getAll('curriculum')
            .filter(
              (id): id is string =>
                typeof id === 'string' &&
                data.curriculum.some((lesson) => lesson.id === id),
            ),
      createdAt: current?.createdAt ?? new Date().toISOString(),
    };
    const saved = await commit((state) => saveReport(state, report));
    if (!saved) return SAVE_ERROR;
    navigate(
      { name: 'student', id: student.id, tab: 'aulas' },
      {
        replace: true,
        flash: current
          ? 'Relatório de aula atualizado.'
          : `Aula de ${formatDate(date)} registrada.`,
      },
    );
  }

  async function remove(report: LessonReport) {
    const saved = await commit((state) => deleteReport(state, report.id));
    setConfirmDelete(false);
    if (saved)
      navigate(
        { name: 'student', id: report.studentId, tab: 'aulas' },
        { replace: true, flash: 'Relatório de aula excluído.' },
      );
  }

  return (
    <div className="page-narrow">
      <PageHeader
        title={current ? 'Editar aula' : 'Registrar aula'}
        description={
          student
            ? `${student.name}${current ? `, aula de ${formatDate(current.date)}` : ''}`
            : 'Escolha o aluno e preencha o relatório.'
        }
        back={
          <AppLink to={back} className="back-link">
            <Icon name="arrowLeft" size={16} />
            {student ? student.name : 'Início'}
          </AppLink>
        }
      />
      <Form
        label={current ? 'Editar aula' : 'Registrar aula'}
        onSubmit={submit}
      >
        <section className="card" aria-labelledby="report-basics">
          <h2 id="report-basics">Aula</h2>
          <div className="form-grid">
            {studentId === null && (
              <div className="span-2">
                <Field label="Aluno">
                  <SelectInput
                    name="studentId"
                    placeholder="Selecione o aluno"
                    options={selectable}
                    value={chosenId}
                    onChange={setChosenId}
                    required
                  />
                </Field>
              </div>
            )}
            <Field label="Data da aula">
              <DateInput
                name="date"
                required
                defaultValue={current?.date ?? todayIso()}
              />
            </Field>
            <div className="span-2">
              <ChoiceGroup
                legend="Tipo de aula"
                name="type"
                options={options(LESSON_TYPES, lessonTypeLabels)}
                value={type}
                onChange={setType}
              />
            </div>
          </div>
        </section>

        {/* Os dois blocos ficam montados: trocar o tipo não apaga o que já
            foi digitado. Só o bloco do tipo escolhido é lido ao salvar. */}
        <section
          className="card"
          aria-labelledby="report-cancel"
          hidden={type !== 'cancelled'}
        >
          <h2 id="report-cancel">Cancelamento</h2>
          <Field
            label="Motivo e combinados"
            hint="Ex.: quem cancelou, com quanta antecedência e se haverá reposição."
          >
            <TextArea
              name="reason"
              defaultValue={current?.type === 'cancelled' ? current.notes : ''}
            />
          </Field>
        </section>
        <div className="stack" hidden={type === 'cancelled'}>
          {/* A chave recria os campos ao trocar de aluno (link do caderno e
              lições já feitas mudam). */}
          <TaughtFields
            key={chosenId}
            current={current}
            notebookUrl={current?.notebookUrl ?? student?.notebookUrl ?? ''}
            groups={groups}
            student={student}
            done={done}
          />
        </div>

        <div className="form-actions">
          <ActionButton type="submit" icon="check">
            Salvar aula
          </ActionButton>
          <Button onClick={() => navigate(back)}>Cancelar</Button>
          {current && (
            <span className="form-actions__end">
              <Button
                variant="text"
                icon="trash"
                onClick={() => setConfirmDelete(true)}
              >
                Excluir aula
              </Button>
            </span>
          )}
        </div>
      </Form>
      {current && confirmDelete && (
        <ConfirmDialog
          title="Excluir este relatório?"
          confirmLabel="Excluir aula"
          onConfirm={() => remove(current)}
          onCancel={() => setConfirmDelete(false)}
        >
          <p>
            O relatório da aula de {formatDate(current.date)} será apagado deste
            aparelho, e as lições marcadas nele deixam de contar como feitas.
          </p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function TaughtFields({
  current,
  notebookUrl,
  groups,
  student,
  done,
}: {
  current: LessonReport | null;
  notebookUrl: string;
  groups: ReturnType<typeof groupByMaterial>;
  student: Student | null;
  done: Map<string, string[]>;
}) {
  const taught = current?.type === 'cancelled' ? null : current;
  const [showAll, setShowAll] = useState(false);
  const own = student
    ? lessonsForStudent(groups, student, taught?.curriculumIds ?? [])
    : [];
  const visible = showAll ? groups : own;
  const countLessons = (items: typeof groups) =>
    items.reduce((total, group) => total + group.lessons.length, 0);
  const hidden = countLessons(groups) - countLessons(own);
  return (
    <>
      <section className="card" aria-labelledby="report-content">
        <h2 id="report-content">Conteúdo</h2>
        <Field label="O que vimos">
          <TextArea
            name="topics"
            rows={4}
            required
            defaultValue={taught?.topics}
          />
        </Field>
        <fieldset className="lesson-picker">
          <legend>Lições do material</legend>
          {groups.length === 0 ? (
            <p className="text-muted">
              Nenhuma lição no catálogo. Cadastre o material em{' '}
              <AppLink to={{ name: 'curriculum' }}>Lições</AppLink> para marcar
              o que cada aluno já fez.
            </p>
          ) : !student ? (
            <p className="text-muted">
              Escolha o aluno para ver as lições dele.
            </p>
          ) : (
            <>
              {own.length === 0 && !showAll && (
                <p className="text-muted">
                  Nenhuma lição escolhida para {student.name}. Escolha na aba
                  Lições da ficha ou mostre todas as lições.
                </p>
              )}
              {hidden > 0 && (
                <p className="lesson-picker__toggle">
                  <Button
                    variant="text"
                    aria-expanded={showAll}
                    onClick={() => setShowAll(!showAll)}
                  >
                    {showAll
                      ? 'Mostrar só as lições do aluno'
                      : `Mostrar todas as lições (${hidden} ${hidden === 1 ? 'oculta' : 'ocultas'})`}
                  </Button>
                  {showAll && (
                    <span className="text-muted">
                      Lição marcada fora da lista passa a fazer parte das lições
                      do aluno.
                    </span>
                  )}
                </p>
              )}
              {visible.map((group) => (
                <div key={group.material} className="lesson-picker__group">
                  <h3>{group.material}</h3>
                  {group.lessons.map((lesson) => {
                    const dates = done.get(lesson.id);
                    return (
                      <Checkbox
                        key={lesson.id}
                        name="curriculum"
                        value={lesson.id}
                        label={lesson.title}
                        {...(dates
                          ? {
                              description: `Já feita em ${dates.map(formatDate).join(', ')}`,
                            }
                          : {})}
                        defaultChecked={
                          taught?.curriculumIds.includes(lesson.id) ?? false
                        }
                      />
                    );
                  })}
                </div>
              ))}
            </>
          )}
        </fieldset>
      </section>

      <section className="card" aria-labelledby="report-evaluation">
        <h2 id="report-evaluation">Avaliação</h2>
        <ChoiceGroup
          legend="Desempenho"
          name="performance"
          options={options(PERFORMANCES, performanceLabels)}
          defaultValue={taught?.performance ?? null}
        />
        <ChoiceGroup
          legend="Nível de português usado em aula"
          name="portugueseUse"
          options={options(PORTUGUESE_USES, portugueseUseLabels)}
          defaultValue={taught?.portugueseUse ?? null}
        />
        <ChoiceGroup
          legend="Homework da aula anterior"
          name="homeworkStatus"
          options={options(HOMEWORK_STATUSES, homeworkStatusLabels)}
          defaultValue={taught?.homeworkStatus ?? null}
        />
      </section>

      <section className="card" aria-labelledby="report-next">
        <h2 id="report-next">Tarefa e anotações</h2>
        <Field
          label="Tarefa de casa"
          hint="O que o aluno deve fazer até a próxima aula."
        >
          <TextArea
            name="homeworkAssigned"
            defaultValue={taught?.homeworkAssigned}
          />
        </Field>
        <Field label="Link do caderno online">
          <TextInput
            type="url"
            name="notebookUrl"
            placeholder="https://"
            autoComplete="off"
            defaultValue={notebookUrl}
          />
        </Field>
        <Field label="Observações">
          <TextArea name="notes" defaultValue={taught?.notes} />
        </Field>
      </section>
    </>
  );
}
