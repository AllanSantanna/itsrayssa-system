import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import {
  clampDate,
  maskDate,
  MONTH_SHORT,
  monthWeeks,
  parseTypedDate,
  WEEKDAYS,
  isWithin,
  weekdayOf,
} from '../dates/calendar';
import {
  addDays,
  addMonths,
  formatDate,
  formatDayMonth,
  formatMonth,
  monthOf,
  todayIso,
} from '../dates/civilDate';
import { useFieldControl } from '../forms/fieldContext';
import { Icon } from './Icon';

type View = 'days' | 'months' | 'years';
const YEARS_PER_PAGE = 12;

const keyMoves: Record<string, (date: string, shift: boolean) => string> = {
  ArrowLeft: (date) => addDays(date, -1),
  ArrowRight: (date) => addDays(date, 1),
  ArrowUp: (date) => addDays(date, -7),
  ArrowDown: (date) => addDays(date, 7),
  PageUp: (date, shift) => addMonths(date, shift ? -12 : -1),
  PageDown: (date, shift) => addMonths(date, shift ? 12 : 1),
};

/**
 * Controle oficial de data, com o calendário do sistema (mesmo visual nos
 * temas claro e escuro). A professora pode digitar (`15031995` vira
 * `15/03/1995`) ou escolher no calendário: setas mudam o dia, Page Up/Down o
 * mês (com Shift, o ano), Home/End o início e o fim da semana, Enter escolhe
 * e Esc fecha. O título do mês abre a escolha rápida de ano e mês.
 *
 * O `FormData` recebe, em `name`, a data ISO (`AAAA-MM-DD`) num campo
 * oculto; data incompleta vai como foi digitada, para `readDate` recusar.
 * Use dentro de `Field`.
 */
export function DateInput({
  name,
  defaultValue = '',
  min,
  max,
  required = false,
  disabled = false,
}: {
  name: string;
  /** Data ISO inicial (`AAAA-MM-DD`) ou vazio. */
  defaultValue?: string;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
}) {
  const field = useFieldControl();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const [text, setText] = useState(() =>
    defaultValue ? formatDate(defaultValue) : '',
  );
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>('days');
  const [cursor, setCursor] = useState(todayIso());
  const focusCursor = useRef(false);
  const selected = parseTypedDate(text);
  const today = todayIso();

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);

  useEffect(() => {
    if (!open || !focusCursor.current) return;
    focusCursor.current = false;
    root.current
      ?.querySelector<HTMLElement>(
        view === 'days'
          ? `[data-date="${cursor}"]`
          : '.calendar__options [aria-pressed="true"], .calendar__options button',
      )
      ?.focus();
  }, [open, view, cursor]);

  function show() {
    setCursor(clampDate(selected ?? today, min, max));
    setView('days');
    focusCursor.current = true;
    setOpen(true);
  }

  function close(returnFocus: 'input' | 'toggle' | null) {
    setOpen(false);
    if (returnFocus === 'input') input.current?.focus();
    if (returnFocus === 'toggle') toggle.current?.focus();
  }

  function choose(date: string) {
    setText(formatDate(date));
    close('input');
  }

  function move(next: string) {
    focusCursor.current = true;
    setCursor(clampDate(next, min, max));
  }

  function onGridKey(event: KeyboardEvent<HTMLElement>) {
    const weekday = weekdayOf(cursor);
    const moved =
      keyMoves[event.key]?.(cursor, event.shiftKey) ??
      (event.key === 'Home'
        ? addDays(cursor, -weekday)
        : event.key === 'End'
          ? addDays(cursor, 6 - weekday)
          : null);
    if (moved === null) return;
    event.preventDefault();
    move(moved);
  }

  const month = monthOf(cursor);
  const year = Number(cursor.slice(0, 4));
  const firstYear = year - (year % YEARS_PER_PAGE);
  const titleId = `${id}-title`;
  const canPick = (date: string) => isWithin(date, min, max);

  return (
    <div
      ref={root}
      className="date-input"
      onBlur={(event) => {
        // Sair do calendário com Tab fecha a janela.
        if (
          open &&
          event.relatedTarget instanceof Node &&
          !root.current?.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
    >
      <input
        ref={input}
        className="control"
        inputMode="numeric"
        autoComplete="off"
        placeholder="dd/mm/aaaa"
        required={required}
        disabled={disabled}
        {...field}
        value={text}
        onChange={(event) => setText(maskDate(event.target.value))}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && event.altKey) {
            event.preventDefault();
            show();
          }
        }}
      />
      <button
        ref={toggle}
        type="button"
        className="date-input__toggle"
        aria-label="Escolher no calendário"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? `${id}-calendar` : undefined}
        disabled={disabled}
        onClick={() => (open ? close(null) : show())}
      >
        <Icon name="calendar" size={18} />
      </button>
      <input type="hidden" name={name} value={selected ?? text} />

      {open && (
        <div
          id={`${id}-calendar`}
          className="calendar"
          role="dialog"
          aria-modal="false"
          aria-labelledby={titleId}
          onKeyDown={(event) => {
            if (event.key !== 'Escape') return;
            // Não deixa o Esc fechar também um diálogo em volta (Modal).
            event.preventDefault();
            event.stopPropagation();
            close('toggle');
          }}
        >
          <div className="calendar__header">
            <button
              type="button"
              className="calendar__nav"
              aria-label={
                view === 'days'
                  ? 'Mês anterior'
                  : view === 'months'
                    ? 'Ano anterior'
                    : 'Anos anteriores'
              }
              onClick={() =>
                setCursor(
                  addMonths(
                    cursor,
                    view === 'days'
                      ? -1
                      : view === 'months'
                        ? -12
                        : -12 * YEARS_PER_PAGE,
                  ),
                )
              }
            >
              <Icon name="chevronLeft" size={18} />
            </button>
            <button
              type="button"
              id={titleId}
              className="calendar__title"
              aria-label={
                view === 'days'
                  ? `${formatMonth(month)}. Escolher mês e ano`
                  : view === 'months'
                    ? `${year}. Escolher ano`
                    : `${firstYear} a ${firstYear + YEARS_PER_PAGE - 1}`
              }
              onClick={() => {
                focusCursor.current = true;
                setView(
                  view === 'days'
                    ? 'years'
                    : view === 'years'
                      ? 'days'
                      : 'years',
                );
              }}
            >
              {view === 'days'
                ? formatMonth(month)
                : view === 'months'
                  ? String(year)
                  : `${firstYear} a ${firstYear + YEARS_PER_PAGE - 1}`}
              <Icon name="chevronDown" size={16} />
            </button>
            <button
              type="button"
              className="calendar__nav"
              aria-label={
                view === 'days'
                  ? 'Próximo mês'
                  : view === 'months'
                    ? 'Próximo ano'
                    : 'Próximos anos'
              }
              onClick={() =>
                setCursor(
                  addMonths(
                    cursor,
                    view === 'days'
                      ? 1
                      : view === 'months'
                        ? 12
                        : 12 * YEARS_PER_PAGE,
                  ),
                )
              }
            >
              <Icon name="chevronRight" size={18} />
            </button>
          </div>

          {view === 'days' && (
            <table
              className="calendar__grid"
              role="grid"
              aria-labelledby={titleId}
              onKeyDown={onGridKey}
            >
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
                {monthWeeks(month).map((week) => (
                  <tr key={week.find(Boolean)}>
                    {week.map((date, index) => (
                      <td
                        key={date ?? `vazio-${index}`}
                        aria-selected={date ? date === selected : undefined}
                      >
                        {date && (
                          <button
                            type="button"
                            className="calendar__day"
                            data-date={date}
                            tabIndex={date === cursor ? 0 : -1}
                            aria-label={`${formatDayMonth(date)} de ${date.slice(0, 4)}, ${WEEKDAYS[weekdayOf(date)]!.long}`}
                            aria-current={date === today ? 'date' : undefined}
                            aria-pressed={date === selected}
                            disabled={!canPick(date)}
                            onClick={() => choose(date)}
                          >
                            {Number(date.slice(8, 10))}
                          </button>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {view === 'years' && (
            <div className="calendar__options">
              {Array.from({ length: YEARS_PER_PAGE }, (_, index) => {
                const option = firstYear + index;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={option === year}
                    onClick={() => {
                      focusCursor.current = true;
                      setCursor(
                        clampDate(
                          addMonths(cursor, (option - year) * 12),
                          min,
                          max,
                        ),
                      );
                      setView('months');
                    }}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          )}

          {view === 'months' && (
            <div className="calendar__options">
              {MONTH_SHORT.map((label, index) => {
                const current = Number(cursor.slice(5, 7)) - 1;
                return (
                  <button
                    key={label}
                    type="button"
                    aria-pressed={index === current}
                    aria-label={formatMonth(
                      `${year}-${String(index + 1).padStart(2, '0')}`,
                    )}
                    onClick={() => {
                      focusCursor.current = true;
                      setCursor(
                        clampDate(addMonths(cursor, index - current), min, max),
                      );
                      setView('days');
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="calendar__footer">
            <button
              type="button"
              className="button button--text"
              disabled={!canPick(today)}
              onClick={() => choose(today)}
            >
              Hoje
            </button>
            {!required && text && (
              <button
                type="button"
                className="button button--text"
                onClick={() => {
                  setText('');
                  close('input');
                }}
              >
                Limpar
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
