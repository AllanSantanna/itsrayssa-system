import { Fragment, useEffect, useMemo, type ReactNode } from 'react';
import { BillingPage } from '../modules/billing/BillingPage';
import { invoicesToIssue } from '../modules/billing/model';
import { schoolInvoicesToIssue } from '../modules/billing/schools';
import { CurriculumPage } from '../modules/curriculum/CurriculumPage';
import { DashboardPage } from '../modules/dashboard/DashboardPage';
import { ReportFormPage } from '../modules/lessons/ReportFormPage';
import { BackupImport } from '../modules/settings/BackupImport';
import { SchoolFormPage } from '../modules/schools/SchoolFormPage';
import { SchoolPage } from '../modules/schools/SchoolPage';
import { SchoolsPage } from '../modules/schools/SchoolsPage';
import { SettingsPage } from '../modules/settings/SettingsPage';
import { StudentFormPage } from '../modules/students/StudentFormPage';
import { StudentPage } from '../modules/students/StudentPage';
import { StudentsPage } from '../modules/students/StudentsPage';
import { Button } from '../shared/components/Button';
import { Notice } from '../shared/components/Notice';
import { PageHeader } from '../shared/components/PageHeader';
import { createIndexedDbRepository } from '../shared/storage/indexedDbRepository';
import type { StateRepository } from '../shared/storage/stateRepository';
import { appStateSchema, DATABASE_NAME, type AppData } from './appState';
import { Navigation, TopBar, type NavAlert } from './Navigation';
import { SeasonGarland } from './seasons/SeasonGarland';
import { NavigationContext } from './navigation';
import {
  APP_NAME,
  pathOf,
  SECTIONS,
  sectionOf,
  type Route,
  type SectionId,
} from './routes';
import { useAppState, type Commit, type SaveProblem } from './useAppState';
import { useRouter } from './useRouter';
import { useWhatsNew } from './whats-new/useWhatsNew';
import { WhatsNewDialog } from './whats-new/WhatsNewDialog';

const browserRepository = createIndexedDbRepository(
  DATABASE_NAME,
  appStateSchema,
);

const fixedTitles: Partial<Record<Route['name'], string>> = {
  'student-new': 'Novo aluno',
  'student-edit': 'Editar aluno',
  'report-new': 'Registrar aula',
  'report-edit': 'Editar aula',
  'school-new': 'Nova escola',
  'school-edit': 'Editar escola',
};

/** Título da aba do navegador para a tela atual. */
function titleOf(route: Route, data: AppData | null): string {
  const studentId =
    route.name === 'student'
      ? route.id
      : route.name === 'report-edit'
        ? route.studentId
        : null;
  const schoolId = route.name === 'school' ? route.id : null;
  const label =
    fixedTitles[route.name] ??
    data?.students.find((student) => student.id === studentId)?.name ??
    data?.schools.find((school) => school.id === schoolId)?.name ??
    SECTIONS.find((section) => section.id === sectionOf(route))?.label;
  return label ? `${label} · ${APP_NAME}` : APP_NAME;
}

/** Tela correspondente à rota. */
function screenOf(
  route: Route,
  data: AppData,
  commit: Commit,
  replaceAll: (data: AppData) => Promise<boolean>,
): ReactNode {
  switch (route.name) {
    case 'home':
      return <DashboardPage data={data} commit={commit} />;
    case 'students':
      return <StudentsPage data={data} />;
    case 'student-new':
      return <StudentFormPage data={data} commit={commit} studentId={null} />;
    case 'student-edit':
      return (
        <StudentFormPage data={data} commit={commit} studentId={route.id} />
      );
    case 'student':
      return (
        <StudentPage
          data={data}
          commit={commit}
          studentId={route.id}
          tab={route.tab}
        />
      );
    case 'report-new':
      return (
        <ReportFormPage
          data={data}
          commit={commit}
          studentId={route.studentId}
          reportId={null}
        />
      );
    case 'report-edit':
      return (
        <ReportFormPage
          data={data}
          commit={commit}
          studentId={route.studentId}
          reportId={route.reportId}
        />
      );
    case 'schools':
      return <SchoolsPage data={data} />;
    case 'school-new':
      return <SchoolFormPage data={data} commit={commit} schoolId={null} />;
    case 'school-edit':
      return <SchoolFormPage data={data} commit={commit} schoolId={route.id} />;
    case 'school':
      return <SchoolPage data={data} commit={commit} schoolId={route.id} />;
    case 'curriculum':
      return <CurriculumPage data={data} commit={commit} />;
    case 'billing':
      return <BillingPage data={data} commit={commit} month={route.month} />;
    case 'settings':
      return (
        <SettingsPage data={data} commit={commit} replaceAll={replaceAll} />
      );
  }
}

/** Pendências que aparecem como contador na navegação. */
function navAlertsOf(data: AppData): Partial<Record<SectionId, NavAlert>> {
  const invoices =
    invoicesToIssue(data.students, data.payments).length +
    schoolInvoicesToIssue(data.schools, data.schoolPayments).length;
  return {
    billing: {
      count: invoices,
      label:
        invoices === 1
          ? '1 nota fiscal a emitir'
          : `${invoices} notas fiscais a emitir`,
    },
  };
}

export function App({
  repository = browserRepository,
}: {
  /** Os testes injetam um repositório isolado. */
  repository?: StateRepository<AppData>;
}) {
  const { hydration, saveProblem, commit, replaceAll } =
    useAppState(repository);
  const { route, navigate, flash, dismissFlash } = useRouter();
  const navigation = useMemo(() => ({ route, navigate }), [route, navigate]);
  const data = hydration.status === 'ready' ? hydration.data : null;
  const alerts = data ? navAlertsOf(data) : null;
  const whatsNew = useWhatsNew({
    ready: data !== null,
    hasData: (data?.students.length ?? 0) > 0,
    onHome: route.name === 'home',
  });

  useEffect(() => {
    document.title = titleOf(route, data);
  }, [route, data]);

  let content;
  if (hydration.status === 'loading')
    content = (
      <p role="status" className="text-muted">
        Carregando dados…
      </p>
    );
  else if (hydration.status === 'unavailable')
    content = (
      <>
        <PageHeader title="Armazenamento indisponível" />
        <Notice tone="error">
          O navegador não permitiu acessar os dados deste aparelho. Nada foi
          alterado. Verifique se a navegação privada está desligada e se o site
          tem permissão para guardar dados, e recarregue a página.
        </Notice>
      </>
    );
  else if (hydration.status === 'protected')
    content = (
      <>
        <PageHeader title="Dados protegidos" />
        <div className="stack">
          <Notice tone="warning">
            {hydration.reason === 'newer-version'
              ? 'Os dados deste aparelho foram salvos por uma versão mais nova do sistema. Feche as outras abas e recarregue a página para usar a versão atual.'
              : 'Os dados deste aparelho não puderam ser lidos. Eles foram preservados sem nenhuma alteração. Para continuar, restaure um backup.'}
          </Notice>
          <section className="card" aria-labelledby="restore-title">
            <h2 id="restore-title">Restaurar backup</h2>
            <p className="text-muted">
              Antes de restaurar, os dados atuais são guardados numa cópia
              interna.
            </p>
            <BackupImport replaceAll={replaceAll} />
          </section>
        </div>
      </>
    );
  else
    // A chave pelo caminho recria a tela ao trocar de aluno ou de aula, sem
    // reaproveitar valores de formulário da tela anterior.
    content = (
      <Fragment key={pathOf(route)}>
        {screenOf(route, hydration.data, commit, replaceAll)}
      </Fragment>
    );

  return (
    <NavigationContext value={navigation}>
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <TopBar alerts={alerts} />
      {alerts && <Navigation alerts={alerts} />}
      <main id="conteudo" className="app-main" tabIndex={-1}>
        <SeasonGarland />
        {saveProblem && <SaveProblemNotice problem={saveProblem} />}
        {flash && (
          <div className="flash">
            <Notice tone="success" live>
              <span className="flash__row">
                {flash}
                <Button variant="text" onClick={dismissFlash}>
                  Fechar
                </Button>
              </span>
            </Notice>
          </div>
        )}
        {content}
      </main>
      {whatsNew.release && (
        <WhatsNewDialog release={whatsNew.release} onClose={whatsNew.close} />
      )}
    </NavigationContext>
  );
}

function SaveProblemNotice({ problem }: { problem: NonNullable<SaveProblem> }) {
  return (
    <div className="flash">
      <Notice tone="error" live>
        {problem === 'conflict' ? (
          <>
            <span>
              Os dados foram alterados em outra aba ou janela deste aparelho. A
              última alteração não foi salva.
            </span>
            <span>
              <Button onClick={() => window.location.reload()}>
                Recarregar página
              </Button>
            </span>
          </>
        ) : (
          'O navegador não permitiu salvar a última alteração. Os dados anteriores foram preservados. Verifique o espaço livre no aparelho e tente de novo.'
        )}
      </Notice>
    </div>
  );
}
