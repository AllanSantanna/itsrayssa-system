import { useState } from 'react';
import { MONTH_SHORT } from '../../shared/dates/calendar';
import { formatMonth } from '../../shared/dates/civilDate';
import { useAmounts } from '../../shared/money/useAmounts';
import { axisTicks, type MonthIncome } from './income';

const shortMonth = (month: string) =>
  MONTH_SHORT[Number(month.slice(5, 7)) - 1] ?? month;

function describe(
  item: MonthIncome,
  hidden: boolean,
  formatCents: (cents: number) => string,
): string {
  if (hidden) return `${formatMonth(item.month)}: valores ocultos`;
  return `${formatMonth(item.month)}: ${formatCents(item.totalCents)} (alunos ${formatCents(item.studentsCents)}, escolas ${formatCents(item.schoolsCents)})`;
}

/**
 * Colunas empilhadas com o que entrou em cada mês: mensalidades de alunos
 * embaixo e escolas de inglês em cima. Tem legenda, dica ao passar o mouse
 * ou focar a coluna, valor do mês mais recente e tabela com todos os valores.
 * Com os valores ocultos, ficam só as proporções entre os meses.
 */
export function IncomeChart({ income }: { income: readonly MonthIncome[] }) {
  const { hidden, formatCents, formatCentsCompact } = useAmounts();
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(0, ...income.map((item) => item.totalCents));
  const ticks = axisTicks(max);
  const top = ticks.at(-1) ?? 0;
  const total = income.reduce((sum, item) => sum + item.totalCents, 0);
  const percent = (cents: number) => (top > 0 ? (cents / top) * 100 : 0);
  const first = income[0];
  const last = income.at(-1);

  return (
    <section className="card" aria-labelledby="billing-income">
      <div className="card__header">
        <h2 id="billing-income">Quanto você ganhou</h2>
        <span className="text-muted">
          {first && last
            ? `${formatMonth(first.month)} a ${formatMonth(last.month)}: ${formatCents(total)}`
            : ''}
        </span>
      </div>
      {total === 0 ? (
        <p className="text-muted">
          Nenhum valor recebido nestes 12 meses. Os pagamentos registrados
          aparecem aqui.
        </p>
      ) : (
        <>
          <ul className="chart-legend" aria-label="Legenda">
            <li>
              <span className="chart-legend__swatch chart-swatch--students" />
              Alunos
            </li>
            <li>
              <span className="chart-legend__swatch chart-swatch--schools" />
              Escolas de inglês
            </li>
          </ul>
          <div className="income-chart">
            <div className="income-chart__axis" aria-hidden="true">
              {ticks.map((tick) => (
                <span key={tick} style={{ bottom: `${percent(tick)}%` }}>
                  {formatCentsCompact(tick)}
                </span>
              ))}
            </div>
            <div className="income-chart__plot">
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className="income-chart__grid"
                  style={{ bottom: `${percent(tick)}%` }}
                />
              ))}
              <ol className="income-chart__cols" aria-label="Ganhos por mês">
                {income.map((item, index) => {
                  const isLast = index === income.length - 1;
                  const edge =
                    index < 3
                      ? ' is-start'
                      : index > income.length - 4
                        ? ' is-end'
                        : '';
                  return (
                    <li key={item.month} className="income-chart__col">
                      <button
                        type="button"
                        className="income-chart__hit"
                        aria-label={describe(item, hidden, formatCents)}
                        onMouseEnter={() => setActive(index)}
                        onMouseLeave={() => setActive(null)}
                        onFocus={() => setActive(index)}
                        onBlur={() => setActive(null)}
                      >
                        <span
                          className="income-chart__bar"
                          style={{ height: `${percent(item.totalCents)}%` }}
                        >
                          {item.schoolsCents > 0 && (
                            <span
                              className="income-chart__segment chart-swatch--schools"
                              style={{
                                flexGrow: item.schoolsCents,
                              }}
                            />
                          )}
                          {item.studentsCents > 0 && (
                            <span
                              className="income-chart__segment chart-swatch--students"
                              style={{
                                flexGrow: item.studentsCents,
                              }}
                            />
                          )}
                          {isLast && item.totalCents > 0 && (
                            <span
                              className="income-chart__value"
                              aria-hidden="true"
                            >
                              {formatCentsCompact(item.totalCents)}
                            </span>
                          )}
                        </span>
                      </button>
                      <span className="income-chart__label" aria-hidden="true">
                        {shortMonth(item.month)}
                      </span>
                      {active === index && (
                        <span
                          className={`income-chart__tip${edge}`}
                          aria-hidden="true"
                        >
                          <strong className="capitalize">
                            {formatMonth(item.month)}
                          </strong>
                          <span>
                            <span className="chart-legend__swatch chart-swatch--students" />
                            Alunos: {formatCents(item.studentsCents)}
                          </span>
                          <span>
                            <span className="chart-legend__swatch chart-swatch--schools" />
                            Escolas: {formatCents(item.schoolsCents)}
                          </span>
                          <span>Total: {formatCents(item.totalCents)}</span>
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
          <details className="chart-table">
            <summary>Ver em tabela</summary>
            <table>
              <thead>
                <tr>
                  <th scope="col">Mês</th>
                  <th scope="col">Alunos</th>
                  <th scope="col">Escolas</th>
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                {income.map((item) => (
                  <tr key={item.month}>
                    <th scope="row" className="capitalize">
                      {formatMonth(item.month)}
                    </th>
                    <td>{formatCents(item.studentsCents)}</td>
                    <td>{formatCents(item.schoolsCents)}</td>
                    <td>{formatCents(item.totalCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        </>
      )}
    </section>
  );
}
