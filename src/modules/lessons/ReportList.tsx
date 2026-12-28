import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { useNavigation } from '../../app/navigationContext';
import { ActionButton } from '../../shared/components/ActionButton';
import { Badge } from '../../shared/components/Badge';
import { EmptyState } from '../../shared/components/EmptyState';
import { Icon } from '../../shared/components/Icon';
import { formatDate } from '../../shared/dates/civilDate';
import {
  homeworkStatusLabels,
  isTaught,
  lessonTypeLabels,
  performanceLabels,
  portugueseUseLabels,
  reportsOf,
  type LessonReport,
} from './model';
import {
  homeworkTones,
  lessonTypeTones,
  performanceTones,
} from './presentation';

/** Histórico de relatórios de aula de um aluno, do mais recente. */
export function ReportList({
  data,
  studentId,
  heading,
}: {
  data: AppData;
  studentId: string;
  heading: string;
}) {
  const { navigate } = useNavigation();
  const reports = reportsOf(data.reports, studentId);
  const taught = reports.filter(isTaught);
  const makeups = reports.filter((report) => report.type === 'makeup').length;
  const cancelled = reports.length - taught.length;
  const lessons = new Map(data.curriculum.map((lesson) => [lesson.id, lesson]));

  return (
    <section className="card" aria-labelledby="report-list-title">
      <div className="card__header">
        <div>
          <h2 id="report-list-title">{heading}</h2>
          {reports.length > 0 && (
            <p className="text-muted">
              {taught.length}{' '}
              {taught.length === 1 ? 'aula dada' : 'aulas dadas'}
              {makeups > 0 &&
                ` (${makeups} ${makeups === 1 ? 'reposição' : 'reposições'})`}
              {cancelled > 0 &&
                `, ${cancelled} ${cancelled === 1 ? 'cancelamento' : 'cancelamentos'}`}
              .
            </p>
          )}
        </div>
        {reports.length > 0 && (
          <ActionButton
            icon="plus"
            onClick={() => navigate({ name: 'report-new', studentId })}
          >
            Registrar aula
          </ActionButton>
        )}
      </div>
      {reports.length === 0 ? (
        <EmptyState
          icon="file"
          title="Nenhuma aula registrada"
          action={
            <ActionButton
              icon="plus"
              onClick={() => navigate({ name: 'report-new', studentId })}
            >
              Registrar aula
            </ActionButton>
          }
        >
          Registre o que foi visto, o desempenho e a tarefa de casa depois de
          cada aula.
        </EmptyState>
      ) : (
        <ul className="list">
          {reports.map((report) => (
            <li key={report.id}>
              <ReportItem
                report={report}
                lessonTitles={report.curriculumIds.flatMap((id) => {
                  const lesson = lessons.get(id);
                  return lesson ? [`${lesson.material}: ${lesson.title}`] : [];
                })}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ReportItem({
  report,
  lessonTitles,
}: {
  report: LessonReport;
  lessonTitles: string[];
}) {
  return (
    <article
      className="report"
      aria-label={`Aula de ${formatDate(report.date)}`}
    >
      <div className="report__head">
        <span className="report__date">{formatDate(report.date)}</span>
        <Badge tone={lessonTypeTones[report.type]}>
          {lessonTypeLabels[report.type]}
        </Badge>
        {report.performance && (
          <Badge tone={performanceTones[report.performance]}>
            {`Desempenho: ${performanceLabels[report.performance]}`}
          </Badge>
        )}
        <span className="report__actions">
          <AppLink
            className="button button--text"
            to={{
              name: 'report-edit',
              studentId: report.studentId,
              reportId: report.id,
            }}
            aria-label={`Editar aula de ${formatDate(report.date)}`}
          >
            <Icon name="edit" size={18} />
            Editar
          </AppLink>
        </span>
      </div>
      {report.type === 'cancelled' ? (
        <p className="text-muted pre-line">
          {report.notes || 'Sem motivo registrado.'}
        </p>
      ) : (
        <dl className="details">
          {report.topics && (
            <div className="span-2">
              <dt>O que vimos</dt>
              <dd>{report.topics}</dd>
            </div>
          )}
          {lessonTitles.length > 0 && (
            <div className="span-2">
              <dt>Lições</dt>
              <dd>{lessonTitles.join('\n')}</dd>
            </div>
          )}
          {report.homeworkStatus && (
            <div>
              <dt>Homework da aula anterior</dt>
              <dd>
                <Badge tone={homeworkTones[report.homeworkStatus]}>
                  {homeworkStatusLabels[report.homeworkStatus]}
                </Badge>
              </dd>
            </div>
          )}
          {report.portugueseUse && (
            <div>
              <dt>Português em aula</dt>
              <dd>{portugueseUseLabels[report.portugueseUse]}</dd>
            </div>
          )}
          {report.homeworkAssigned && (
            <div className="span-2">
              <dt>Tarefa de casa</dt>
              <dd>{report.homeworkAssigned}</dd>
            </div>
          )}
          {report.notes && (
            <div className="span-2">
              <dt>Observações</dt>
              <dd>{report.notes}</dd>
            </div>
          )}
          {report.notebookUrl && (
            <div className="span-2">
              <dt>Caderno online</dt>
              <dd>
                <a
                  href={report.notebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Abrir caderno
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              </dd>
            </div>
          )}
        </dl>
      )}
    </article>
  );
}
