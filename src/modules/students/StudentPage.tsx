import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { useNavigation } from '../../app/navigationContext';
import { STUDENT_TABS, type StudentTab } from '../../app/routes';
import type { Commit } from '../../app/useAppState';
import { StudentBilling } from '../billing/StudentBilling';
import { StudentLessons } from '../curriculum/StudentLessons';
import { ReportList } from '../lessons/ReportList';
import { ActionButton } from '../../shared/components/ActionButton';
import { Avatar } from '../../shared/components/Avatar';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { Icon } from '../../shared/components/Icon';
import { PAGE_TITLE_ID } from '../../shared/components/PageHeader';
import { todayIso } from '../../shared/dates/civilDate';
import { contractState, initials, type Student } from './model';
import { contractBadge } from './presentation';
import { StudentNotFound } from './StudentFormPage';
import { StudentSummary } from './StudentSummary';

/** Ficha do aluno: cabeçalho com ações e abas de resumo, aulas, lições e financeiro. */
export function StudentPage({
  data,
  commit,
  studentId,
  tab,
}: {
  data: AppData;
  commit: Commit;
  studentId: string;
  tab: StudentTab;
}) {
  const student = data.students.find((item) => item.id === studentId);
  if (!student) return <StudentNotFound />;
  return (
    <>
      <StudentHeader student={student} />
      <nav className="tabs" aria-label="Seções do aluno">
        {STUDENT_TABS.map((item) => (
          <AppLink
            key={item.id}
            to={{ name: 'student', id: student.id, tab: item.id }}
            aria-current={item.id === tab ? 'page' : undefined}
          >
            {item.label}
          </AppLink>
        ))}
      </nav>
      {tab === 'resumo' && (
        <StudentSummary data={data} commit={commit} student={student} />
      )}
      {tab === 'aulas' && (
        <ReportList
          data={data}
          studentId={student.id}
          heading="Relatórios de aula"
        />
      )}
      {tab === 'licoes' && (
        <StudentLessons data={data} commit={commit} student={student} />
      )}
      {tab === 'financeiro' && (
        <StudentBilling data={data} commit={commit} student={student} />
      )}
    </>
  );
}

function StudentHeader({ student }: { student: Student }) {
  const { navigate } = useNavigation();
  const contract = contractBadge(contractState(student, todayIso()));
  return (
    <header className="page-header">
      <div className="page-header__text">
        <AppLink to={{ name: 'students' }} className="back-link">
          <Icon name="arrowLeft" size={16} />
          Alunos
        </AppLink>
        <div className="profile">
          <Avatar name={student.name} initials={initials(student.name)} large />
          <div className="profile__main">
            <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
              {student.name}
            </h1>
            <div className="chips">
              {student.status === 'inactive' ? (
                <Badge tone="neutral">Inativo</Badge>
              ) : (
                <Badge tone="success" icon="check">
                  Ativo
                </Badge>
              )}
              <Badge tone={contract.tone}>{contract.label}</Badge>
              {student.needsInvoice && (
                <Badge tone="accent" icon="receipt">
                  Emite NF
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="page-header__actions">
        <ActionButton
          icon="plus"
          onClick={() =>
            navigate({ name: 'report-new', studentId: student.id })
          }
        >
          Registrar aula
        </ActionButton>
        <Button
          icon="edit"
          onClick={() => navigate({ name: 'student-edit', id: student.id })}
        >
          Editar
        </Button>
      </div>
    </header>
  );
}
