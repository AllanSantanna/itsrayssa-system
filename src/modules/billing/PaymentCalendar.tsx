import { useState } from 'react';
import type { Commit } from '../../app/useAppState';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import type { Tone } from '../../shared/components/tone';
import { monthWeeks, WEEKDAYS } from '../../shared/dates/calendar';
import { formatDayMonth } from '../../shared/dates/civilDate';
import { ChargeList } from './ChargeList';
import {
  DAY_TONES,
  paymentDays,
  type Charge,
  type DayTone,
  type PaymentDay,
} from './model';

const dayTones: Record<DayTone, { tone: Tone; label: string }> = {
  late: { tone: 'error', label: 'Atrasada' },
  pending: { tone: 'warning', label: 'A vencer' },
  paid: { tone: 'success', label: 'Paga' },
  vacation: { tone: 'primary', label: 'Férias' },
};

function dayLabel(day: PaymentDay): string {
  const count = day.charges.length;
  const late = day.charges.filter((charge) => charge.status === 'late').length;
  const pending = day.charges.filter(
    (charge) => charge.status === 'pending',
  ).length;
  const parts = [
    `${count} ${count === 1 ? 'vencimento' : 'vencimentos'}`,
    late > 0 && `${late} ${late === 1 ? 'atrasada' : 'atrasadas'}`,
    pending > 0 && `${pending} a vencer`,
  ].filter(Boolean);
  return `${formatDayMonth(day.date)}: ${parts.join(', ')}`;
}

/**
 * Calendário do mês com os vencimentos das mensalidades. Cada dia com
 * vencimento mostra quantos são e a cor do caso mais urgente (com legenda e
 * texto para leitores de tela); escolher o dia lista as mensalidades dele.
 */
export function PaymentCalendar({
  charges,
  month,
  today,
  commit,
}: {
  charges: readonly Charge[];
  month: string;
  today: string;
  commit: Commit;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const days = paymentDays(charges);
  const chosen = selected ? days.get(selected) : undefined;

  if (days.size === 0)
    return <p className="text-muted">Nenhum vencimento neste mês.</p>;
  return (
    <>
      <table className="pay-calendar" aria-label="Calendário de pagamentos">
        <thead>
          <tr>
            {WEEKDAYS.map((weekday) => (
              <th key={weekday.long} scope="col" abbr={weekday.long}>
                {weekday.short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week, index) => (
            <tr key={index}>
              {week.map((date, column) => {
                if (date === null) return <td key={`vazio-${column}`} />;
                const day = days.get(date);
                const number = Number(date.slice(8, 10));
                return (
                  <td key={date}>
                    {day ? (
                      <button
                        type="button"
                        className={`pay-calendar__day pay-calendar__day--${dayTones[day.tone].tone}`}
                        aria-label={dayLabel(day)}
                        aria-pressed={selected === date}
                        aria-current={date === today ? 'date' : undefined}
                        onClick={() =>
                          setSelected(selected === date ? null : date)
                        }
                      >
                        <span>{number}</span>
                        <span className="pay-calendar__count">
                          {day.charges.length}
                        </span>
                      </button>
                    ) : (
                      <span
                        className="pay-calendar__empty"
                        aria-current={date === today ? 'date' : undefined}
                      >
                        {number}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="chips" aria-label="Legenda">
        {DAY_TONES.map((key) => (
          <Badge key={key} tone={dayTones[key].tone}>
            {dayTones[key].label}
          </Badge>
        ))}
      </div>
      {chosen ? (
        <div className="pay-calendar__details">
          <div className="card__header">
            <h3>Vencimentos em {formatDayMonth(chosen.date)}</h3>
            <Button variant="text" onClick={() => setSelected(null)}>
              Fechar dia
            </Button>
          </div>
          <ChargeList charges={chosen.charges} commit={commit} show="student" />
        </div>
      ) : (
        <p className="text-muted">
          Escolha um dia com vencimento para ver as mensalidades dele.
        </p>
      )}
    </>
  );
}
