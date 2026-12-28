import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { AppLink } from '../../app/AppLink';
import { useNavigation } from '../../app/navigationContext';
import { schoolChargesForMonth } from '../billing/schools';
import { SchoolChargeBadge } from '../billing/SchoolIncome';
import { initials } from '../students/model';
import { ActionButton } from '../../shared/components/ActionButton';
import { Avatar } from '../../shared/components/Avatar';
import { Badge } from '../../shared/components/Badge';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import { EmptyState } from '../../shared/components/EmptyState';
import { PageHeader } from '../../shared/components/PageHeader';
import { SearchInput } from '../../shared/components/SearchInput';
import { monthOf, todayIso } from '../../shared/dates/civilDate';
import { formatPhone } from '../../shared/phone/phone';
import { matchesSchoolSearch } from './model';

const filters = [
  { value: 'active', label: 'Ativas' },
  { value: 'inactive', label: 'Inativas' },
  { value: 'all', label: 'Todas' },
] as const;
type Filter = (typeof filters)[number]['value'];

/** Lista de escolas de inglês com busca e filtro por situação. */
export function SchoolsPage({ data }: { data: AppData }) {
  const { navigate } = useNavigation();
  const [term, setTerm] = useState('');
  const [filter, setFilter] = useState<Filter>('active');
  const today = todayIso();
  const charges = new Map(
    schoolChargesForMonth(
      data.schools,
      data.schoolPayments,
      monthOf(today),
      today,
    ).map((charge) => [charge.school.id, charge]),
  );
  const active = data.schools.filter((school) => school.status === 'active');
  const visible = data.schools
    .filter((school) => filter === 'all' || school.status === filter)
    .filter((school) => matchesSchoolSearch(school, term))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  return (
    <>
      <PageHeader
        title="Escolas"
        description={
          data.schools.length === 0
            ? 'Cadastre as escolas de inglês em que você dá aulas.'
            : `${active.length} ${active.length === 1 ? 'escola ativa' : 'escolas ativas'} de ${data.schools.length} cadastradas.`
        }
        actions={
          <ActionButton
            icon="plus"
            onClick={() => navigate({ name: 'school-new' })}
          >
            Nova escola
          </ActionButton>
        }
      />
      {data.schools.length === 0 ? (
        <section className="card">
          <EmptyState icon="school" title="Nenhuma escola cadastrada">
            Informe o nome, o contato e o valor combinado. Com o valor e o dia
            de pagamento, o Financeiro avisa quando a escola atrasar.
          </EmptyState>
        </section>
      ) : (
        <>
          <div className="toolbar">
            <SearchInput
              label="Buscar escola"
              placeholder="Buscar por escola, contato, e-mail ou telefone"
              value={term}
              onChange={setTerm}
            />
            <ChoiceGroup
              legend="Mostrar"
              name="school-filter"
              options={filters}
              value={filter}
              onChange={setFilter}
            />
          </div>
          <p className="sr-only" role="status">
            {visible.length === 1
              ? '1 escola encontrada.'
              : `${visible.length} escolas encontradas.`}
          </p>
          {visible.length === 0 ? (
            <section className="card">
              <EmptyState icon="search" title="Nenhuma escola encontrada">
                Confira a busca ou mude o filtro.
              </EmptyState>
            </section>
          ) : (
            <ul className="card-grid">
              {visible.map((school) => {
                const charge = charges.get(school.id);
                return (
                  <li key={school.id} className="card student-card">
                    <div className="student-card__top">
                      <Avatar
                        name={school.name}
                        initials={initials(school.name)}
                      />
                      <div className="list-row__main">
                        <AppLink
                          className="list-row__title student-card__link"
                          to={{ name: 'school', id: school.id }}
                        >
                          {school.name}
                        </AppLink>
                        <span className="list-row__meta">
                          {[
                            school.contactName,
                            school.phone
                              ? formatPhone(school.phone)
                              : school.email,
                          ]
                            .filter(Boolean)
                            .join(' · ') || 'Sem contato'}
                        </span>
                      </div>
                    </div>
                    <div className="chips">
                      {school.status === 'inactive' ? (
                        <Badge tone="neutral">Inativa</Badge>
                      ) : charge ? (
                        <SchoolChargeBadge charge={charge} />
                      ) : (
                        school.monthlyFeeCents === 0 && (
                          <Badge tone="neutral">Valor variável</Badge>
                        )
                      )}
                      {school.needsInvoice && (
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
