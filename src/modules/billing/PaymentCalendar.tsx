import { useState } from 'react';
import { deleteTimeOff } from '../../app/commands';
import type { Commit } from '../../app/useAppState';
import { Badge } from '../../shared/components/Badge';
import { Button } from '../../shared/components/Button';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { Icon } from '../../shared/components/Icon';
import { Notice } from '../../shared/components/Notice';
import type { Tone } from '../../shared/components/tone';
import { monthWeeks, WEEKDAYS } from '../../shared/dates/calendar';
import { formatDayMonth, monthOf } from '../../shared/dates/civilDate';
import { ChargeList } from './ChargeList';
import {
  DAY_TONES,
  paymentDays,
  type Charge,
  type DayTone,
  type PaymentDay,
} from './model';
import {
  timeOffInMonth,
  timeOffOn,
  timeOffRange,
  type TimeOff,
} from './timeOff';
import { TimeOffDialog } from './TimeOffDialog';

const dayTones: Record<DayTone, { tone: Tone; label: string }> = {
  late: { tone: 'error', label: 'Atrasada' },
  pending: { tone: 'warning', label: 'A vencer' },
  paid: { tone: 'success', label: 'Paga' },
  vacation: { tone: 'primary', label: 'Férias do aluno' },
};

function dayLabel(
  date: string,
  day: PaymentDay | undefined,
  off: boolean,
): string {
  const parts: string[] = [];
  if (day) {
    const count = day.charges.length;
    const late = day.charges.filter((c) => c.status === 'late').length;
    const pending = day.charges.filter((c) => c.status === 'pending').length;
    parts.push(`${count} ${count === 1 ? 'vencimento' : 'vencimentos'}`);
    if (late > 0)
      parts.push(`${late} ${late === 1 ? 'atrasada' : 'atrasadas'}`);
    if (pending > 0) parts.push(`${pending} a vencer`);
  } else parts.push('sem vencimentos');
  if (off) parts.push('férias da professora');
  return `${formatDayMonth(date)}: ${parts.join(', ')}`;
}

/**
 * Calendário do mês com os vencimentos das mensalidades e as férias da
 * professora. Cada dia com vencimento mostra quantos são e a cor do caso
 * mais urgente; dias de férias têm contorno tracejado e ícone (com legenda e
 * texto para leitores de tela). Escolher um dia lista as mensalidades dele e
 * permite marcar férias a partir dele.
 */
export function PaymentCalendar({
  charges,
  timeOff,
  month,
  today,
  commit,
}: {
  charges: readonly Charge[];
  timeOff: readonly TimeOff[];
  month: string;
  today: string;
  commit: Commit;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    period: TimeOff | null;
    start: string;
  } | null>(null);
  const [removing, setRemoving] = useState<TimeOff | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const days = paymentDays(charges);
  const monthOff = timeOffInMonth(timeOff, month);
  const chosenDay = selected ? days.get(selected) : undefined;
  const chosenOff = selected ? timeOffOn(timeOff, selected) : undefined;
  const defaultStart =
    selected ?? (monthOf(today) === month ? today : `${month}-01`);

  function edit(period: TimeOff | null, start: string) {
    setMessage(null);
    setEditing({ period, start });
  }

  async function remove(period: TimeOff) {
    const saved = await commit((state) => deleteTimeOff(state, period.id));
    setRemoving(null);
    if (saved) setMessage(`Férias de ${timeOffRange(period)} excluídas.`);
  }

  const periodActions = (period: TimeOff) => (
    <>
      <Button
        variant="text"
        aria-label={`Editar férias de ${timeOffRange(period)}`}
        onClick={() => edit(period, period.start)}
      >
        Editar
      </Button>
      <Button
        variant="text"
        aria-label={`Excluir férias de ${timeOffRange(period)}`}
        onClick={() => {
          setMessage(null);
          setRemoving(period);
        }}
      >
        Excluir
      </Button>
    </>
  );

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
                const off = timeOffOn(timeOff, date) !== undefined;
                const classes = [
                  'pay-calendar__day',
                  day
                    ? `pay-calendar__day--${dayTones[day.tone].tone}`
                    : 'pay-calendar__day--plain',
                  off && 'pay-calendar__day--off',
                ]
                  .filter(Boolean)
                  .join(' ');
                return (
                  <td key={date}>
                    <button
                      type="button"
                      className={classes}
                      aria-label={dayLabel(date, day, off)}
                      aria-pressed={selected === date}
                      aria-current={date === today ? 'date' : undefined}
                      onClick={() =>
                        setSelected(selected === date ? null : date)
                      }
                    >
                      <span>{Number(date.slice(8, 10))}</span>
                      {day ? (
                        <span className="pay-calendar__count">
                          {day.charges.length}
                        </span>
                      ) : (
                        off && <Icon name="sun" size={14} />
                      )}
                    </button>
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
        <Badge tone="accent" icon="sun">
          Suas férias
        </Badge>
      </div>
      {message && (
        <Notice tone="success" live>
          {message}
        </Notice>
      )}
      {selected ? (
        <div className="pay-calendar__details">
          <div className="card__header">
            <h3>Dia {formatDayMonth(selected)}</h3>
            <Button variant="text" onClick={() => setSelected(null)}>
              Fechar dia
            </Button>
          </div>
          {chosenOff ? (
            <div className="list-row list-row--wrap">
              <div className="list-row__main">
                <span className="list-row__title">
                  Férias de {timeOffRange(chosenOff)}
                </span>
                {chosenOff.description && (
                  <span className="list-row__meta">
                    {chosenOff.description}
                  </span>
                )}
              </div>
              <div className="list-row__side">{periodActions(chosenOff)}</div>
            </div>
          ) : (
            <div className="card__actions">
              <Button icon="sun" onClick={() => edit(null, selected)}>
                Marcar férias a partir deste dia
              </Button>
            </div>
          )}
          {chosenDay ? (
            <ChargeList
              charges={chosenDay.charges}
              commit={commit}
              show="student"
            />
          ) : (
            <p className="text-muted">Nenhum vencimento neste dia.</p>
          )}
        </div>
      ) : (
        <p className="text-muted">
          Escolha um dia para ver os vencimentos dele ou marcar férias.
        </p>
      )}
      <div className="pay-calendar__details">
        <div className="card__header">
          <h3>Suas férias neste mês</h3>
          <Button icon="sun" onClick={() => edit(null, defaultStart)}>
            Marcar férias
          </Button>
        </div>
        {monthOff.length === 0 ? (
          <p className="text-muted">
            Nenhum período de férias neste mês. As férias só aparecem no
            calendário; as mensalidades continuam iguais.
          </p>
        ) : (
          <ul className="list">
            {monthOff.map((period) => (
              <li key={period.id} className="list-row list-row--wrap">
                <div className="list-row__main">
                  <span className="list-row__title">
                    {timeOffRange(period)}
                  </span>
                  <span className="list-row__meta">
                    {period.description || 'Férias'}
                  </span>
                </div>
                <div className="list-row__side">{periodActions(period)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {editing && (
        <TimeOffDialog
          period={editing.period}
          start={editing.start}
          periods={timeOff}
          commit={commit}
          onClose={(saved) => {
            setEditing(null);
            if (saved) setMessage(saved);
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title="Excluir estas férias?"
          confirmLabel="Excluir férias"
          onConfirm={() => remove(removing)}
          onCancel={() => setRemoving(null)}
        >
          <p>
            O período de {timeOffRange(removing)} sai do calendário. As
            mensalidades não mudam.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
