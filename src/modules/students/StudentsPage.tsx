import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { useNavigation } from '../../app/navigation';
import { chargesForMonth } from '../billing/model';
import { ChargeBadge } from '../billing/ChargeBadge';
import { ActionButton } from '../../shared/components/ActionButton';
import { Avatar } from '../../shared/components/Avatar';
import { Badge } from '../../shared/components/Badge';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import { EmptyState } from '../../shared/components/EmptyState';
import { PageHeader } from '../../shared/components/PageHeader';
import { SearchInput } from '../../shared/components/SearchInput';
import { formatPhone } from '../../shared/phone/phone';
import { monthOf, todayIso } from '../../shared/dates/civilDate';
import { contractState, initials, matchesSearch } from './model';
import { contractBadge } from './presentation';

const filters = [
  { value: 'active', label: 'Ativos' },
  { value: 'inactive', label: 'Inativos' },
  { value: 'all', label: 'Todos' },
] as const;
type Filter = (typeof filters)[number]['value'];

/** Lista de alunos com busca e filtro por situação. */
export function StudentsPage({ data }: { data: AppData }) {
  const { navigate } = useNavigation();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<Filter>('active');
  const today = todayIso();
  const charges = new Map(
    chargesForMonth(data.students, data.payments, monthOf(today), today).map(
      (charge) => [charge.student.id, charge],
    ),
  );
  const active = data.students.filter((student) => student.status === 'active');
  const visible = data.students
    .filter((student) => filter === 'all' || student.status === filter)
    .filter((student) => matchesSearch(student, term))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <>
      <PageHeader
        title="Alunos"
        description={
          data.students.length === 0
            ? 'Cadastre seus alunos para acompanhar aulas e mensalidades.'
            : `${active.length} ${active.length === 1 ? 'aluno ativo' : 'alunos ativos'} de ${data.students.length} cadastrados.`
        }
        actions={
          <ActionButton
            icon="plus"
            onClick={() => navigate({ name: 'student-new' })}
          >
            Novo aluno
          </ActionButton>
        }
      />
      {data.students.length === 0 ? (
        <section className="card">
          <EmptyState icon="users" title="Nenhum aluno cadastrado">
            Comece pelo nome, contato, contrato e mensalidade. O restante pode
            ser preenchido depois.
          </EmptyState>
        </section>
      ) : (
        <>
          <div className="toolbar">
            <SearchInput
              label="Buscar aluno"
              placeholder="Buscar por nome, e-mail ou telefone"
              value={term}
              onChange={setTerm}
            />
            <ChoiceGroup
              legend="Mostrar"
              name="student-filter"
              options={filters}
              value={filter}
              onChange={setFilter}
            />
          </div>
          <p className="sr-only" role="status">
            {visible.length === 1
              ? '1 aluno encontrado.'
              : `${visible.length} alunos encontrados.`}
          </p>
          {visible.length === 0 ? (
            <section className="card">
              <EmptyState icon="search" title="Nenhum aluno encontrado">
                Confira a busca ou mude o filtro.
              </EmptyState>
            </section>
          ) : (
            <ul className="card-grid">
              {visible.map((student) => {
                const charge = charges.get(student.id);
                const contract = contractBadge(contractState(student, today));
                return (
                  <li key={student.id} className="card student-card">
                    <div className="student-card__top">
                      <Avatar
                        name={student.name}
                        initials={initials(student.name)}
                      />
                      <div className="list-row__main">
                        <AppLink
                          className="list-row__title student-card__link"
                          to={{
                            name: 'student',
                            id: student.id,
                            tab: 'resumo',
                          }}
                        >
                          {student.name}
                        </AppLink>
                        <span className="list-row__meta">
                          {student.phone
                            ? formatPhone(student.phone)
                            : student.email || 'Sem contato'}
                        </span>
                      </div>
                    </div>
                    <div className="chips">
                      {student.status === 'inactive' ? (
                        <Badge tone="neutral">Inativo</Badge>
                      ) : (
                        <>
                          {charge && <ChargeBadge charge={charge} />}
                          <Badge tone={contract.tone}>{contract.label}</Badge>
                        </>
                      )}
                      {student.needsInvoice && (
                        <Badge tone="accent" icon="receipt">
                          Emite NF
                        </Badge>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </>
  );
}
