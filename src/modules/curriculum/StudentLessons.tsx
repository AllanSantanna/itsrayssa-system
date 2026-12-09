import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import type { Student } from '../students/model';
import { Badge } from '../../shared/components/Badge';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { ProgressBar } from '../../shared/components/ProgressBar';
import { formatDate } from '../../shared/dates/civilDate';
import { groupByMaterial, lessonsDone } from './model';

/** Aba Lições da ficha: o que o aluno já fez de cada material. */
export function StudentLessons({
  data,
  student,
}: {
  data: AppData;
  student: Student;
}) {
  const groups = groupByMaterial(data.curriculum);
  const done = lessonsDone(data.reports, student.id);
  if (groups.length === 0)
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
