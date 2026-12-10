import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { setStudentMaterials } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import type { Student } from '../students/model';
import { Badge } from '../../shared/components/Badge';
import { Checkbox } from '../../shared/components/Checkbox';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { Notice } from '../../shared/components/Notice';
import { ProgressBar } from '../../shared/components/ProgressBar';
import { formatDate } from '../../shared/dates/civilDate';
import { groupByMaterial, groupsForStudent, lessonsDone } from './model';

/**
 * Aba Lições da ficha: escolha dos materiais que o aluno usa e o que ele já
 * fez de cada um. Material não escolhido não aparece para o aluno.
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
  const [problem, setProblem] = useState(false);
  const allGroups = groupByMaterial(data.curriculum);
  const groups = groupsForStudent(allGroups, student);
  const done = lessonsDone(data.reports, student.id);

  async function toggle(material: string, chosen: boolean) {
    const next = chosen
      ? [...student.materials, material]
      : student.materials.filter((item) => item !== material);
    setProblem(
      !(await commit((state) => setStudentMaterials(state, student.id, next))),
    );
  }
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
          Cadastre as lições do material usado nas aulas. Depois, marque no
          relatório de cada aula quais foram trabalhadas.
        </EmptyState>
      </section>
    );
  return (
    <div className="stack">
      <section className="card" aria-labelledby="student-materials">
        <h2 id="student-materials">Materiais deste aluno</h2>
        <p className="text-muted">
          Só as lições dos materiais marcados aparecem para {student.name} no
          relatório de aula e nesta aba.
        </p>
        {problem && (
          <Notice tone="error" live>
            Não foi possível salvar os materiais. Tente de novo.
          </Notice>
        )}
        <fieldset className="material-picker">
          <legend className="sr-only">Materiais de {student.name}</legend>
          {allGroups.map((group) => (
            <Checkbox
              key={group.material}
              label={group.material}
              description={`${group.lessons.length} ${group.lessons.length === 1 ? 'lição' : 'lições'}`}
              checked={student.materials.includes(group.material)}
              onChange={(chosen) => void toggle(group.material, chosen)}
            />
          ))}
        </fieldset>
      </section>
      {groups.length === 0 && (
        <section className="card">
          <EmptyState icon="book" title="Nenhum material escolhido">
            Marque acima os materiais que {student.name} usa para acompanhar o
            progresso das lições.
          </EmptyState>
        </section>
      )}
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
                {count} de {group.lessons.length} lições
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
