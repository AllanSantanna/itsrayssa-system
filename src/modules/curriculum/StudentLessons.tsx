import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { setStudentLessons } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import type { Student } from '../students/model';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Checkbox } from '../../shared/components/Checkbox';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { Notice } from '../../shared/components/Notice';
import { ProgressBar } from '../../shared/components/ProgressBar';
import { formatDate } from '../../shared/dates/civilDate';
import { groupByMaterial, lessonsDone, lessonsForStudent } from './model';

/**
 * Aba Lições da ficha: escolha das lições do catálogo que o aluno faz e o
 * progresso dele nelas. Lição não escolhida não aparece para o aluno.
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
  const [choosing, setChoosing] = useState(student.lessonIds.length === 0);
  const [problem, setProblem] = useState(false);
  const allGroups = groupByMaterial(data.curriculum);
  const groups = lessonsForStudent(allGroups, student);
  const done = lessonsDone(data.reports, student.id);

  async function save(lessonIds: readonly string[]) {
    const saved = await commit((state) =>
      setStudentLessons(state, student.id, lessonIds),
    );
    setProblem(!saved);
  }
  const toggle = (id: string, chosen: boolean) =>
    save(
      chosen
        ? [...student.lessonIds, id]
        : student.lessonIds.filter((item) => item !== id),
    );
  const toggleAll = (ids: readonly string[], chosen: boolean) =>
    save(
      chosen
        ? [...student.lessonIds, ...ids]
        : student.lessonIds.filter((item) => !ids.includes(item)),
    );

  if (allGroups.length === 0)
    return (
      <section className="card">
        <EmptyState
          icon="book"
          title="Nenhuma lição no catálogo"
          action={
            <AppLink
              to={{ name: 'curriculum' }}
              className="button button--secondary"
            >
              Cadastrar lições
            </AppLink>
          }
        >
          Cadastre as lições na aba Lições. Depois, escolha aqui quais delas
          este aluno vai fazer.
        </EmptyState>
      </section>
    );

  const chosenCount = student.lessonIds.length;
  return (
    <div className="stack">
      <section className="card" aria-labelledby="student-lessons-choice">
        <div className="card__header">
          <h2 id="student-lessons-choice">Lições deste aluno</h2>
          <Button
            variant="text"
            icon={choosing ? 'check' : 'edit'}
            aria-expanded={choosing}
            onClick={() => setChoosing(!choosing)}
          >
            {choosing ? 'Concluir escolha' : 'Escolher lições'}
          </Button>
        </div>
        <p className="text-muted">
          {chosenCount === 0
            ? `Nenhuma lição escolhida. Só as lições escolhidas aparecem para ${student.name} no relatório de aula.`
            : `${chosenCount} ${chosenCount === 1 ? 'lição escolhida' : 'lições escolhidas'}. Só elas aparecem para ${student.name} no relatório de aula.`}
        </p>
        {problem && (
          <Notice tone="error" live>
            Não foi possível salvar a escolha. Tente de novo.
          </Notice>
        )}
        {choosing &&
          allGroups.map((group) => {
            const ids = group.lessons.map((lesson) => lesson.id);
            const chosen = ids.filter((id) => student.lessonIds.includes(id));
            return (
              <fieldset key={group.material} className="lesson-choice">
                <legend>
                  {group.material}{' '}
                  <span className="text-muted">
                    ({chosen.length} de {ids.length})
                  </span>
                </legend>
                <span className="lesson-choice__actions">
                  <Button
                    variant="text"
                    disabled={chosen.length === ids.length}
                    aria-label={`Marcar todas as lições de ${group.material}`}
                    onClick={() => void toggleAll(ids, true)}
                  >
                    Marcar todas
                  </Button>
                  <Button
                    variant="text"
                    disabled={chosen.length === 0}
                    aria-label={`Desmarcar todas as lições de ${group.material}`}
                    onClick={() => void toggleAll(ids, false)}
                  >
                    Desmarcar todas
                  </Button>
                </span>
                <div className="lesson-choice__items">
                  {group.lessons.map((lesson) => (
                    <Checkbox
                      key={lesson.id}
                      label={lesson.title}
                      {...(done.has(lesson.id)
                        ? { description: 'Já feita' }
                        : {})}
                      checked={student.lessonIds.includes(lesson.id)}
                      onChange={(checked) => void toggle(lesson.id, checked)}
                    />
                  ))}
                </div>
              </fieldset>
            );
          })}
      </section>
      {groups.map((group) => {
        const count = group.lessons.filter((lesson) =>
          done.has(lesson.id),
        ).length;
        const nextLesson = group.lessons.find((lesson) => !done.has(lesson.id));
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
                      <span className="lesson-item__title">{lesson.title}</span>
                      <span className="list-row__meta">
                        {dates
                          ? `Feita em ${dates.map(formatDate).join(', ')}`
                          : 'Ainda não feita'}
                      </span>
                    </span>
                    {lesson === nextLesson && (
                      <Badge tone="primary">Próxima</Badge>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
