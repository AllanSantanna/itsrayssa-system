import { useState, type KeyboardEvent } from 'react';
import { useFieldControl } from '../forms/fieldContext';
import { Icon } from './Icon';

const onlyDigits = (text: string) => text.replace(/\D/g, '').slice(0, 9);

/**
 * Controle oficial de quantidade inteira (dia do mês, meses de contrato,
 * número de aulas). Campo com teclado numérico entre “−” e “+”; setas ↑/↓
 * do teclado também ajustam. Os botões ficam fora da ordem de Tab porque o
 * campo já ajusta. Use dentro de `Field`; `label` nomeia os botões.
 */
export function NumberStepper({
  label,
  name,
  min = 0,
  max = 1_000_000,
  value,
  defaultValue,
  onChange,
  required = false,
}: {
  label: string;
  name?: string;
  min?: number;
  max?: number;
  /** Controlado: texto só com dígitos (vazio quando não informado). */
  value?: string;
  defaultValue?: number;
  onChange?: (value: string) => void;
  required?: boolean;
}) {
  const field = useFieldControl();
  const [own, setOwn] = useState(
    defaultValue === undefined ? '' : String(defaultValue),
  );
  const text = value ?? own;
  const number = text === '' ? null : Number(text);

  function set(next: string) {
    if (value === undefined) setOwn(next);
    onChange?.(next);
  }
  function shift(amount: number) {
    const base = number ?? (amount > 0 ? min - amount : min);
    set(String(Math.min(max, Math.max(min, base + amount))));
  }
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    const amount = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    if (amount === undefined) return;
    event.preventDefault();
    shift(amount);
  }

  return (
    <span className="number-stepper">
      <input
        className="control"
        name={name}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        required={required}
        {...field}
        value={text}
        onChange={(event) => set(onlyDigits(event.target.value))}
        onKeyDown={keyDown}
      />
      <button
        type="button"
        className="number-stepper__button number-stepper__button--down"
        tabIndex={-1}
        aria-label={`Diminuir ${label}`}
        disabled={number !== null && number <= min}
        onClick={() => shift(-1)}
      >
        <Icon name="minus" size={18} />
      </button>
      <button
        type="button"
        className="number-stepper__button number-stepper__button--up"
        tabIndex={-1}
        aria-label={`Aumentar ${label}`}
        disabled={number !== null && number >= max}
        onClick={() => shift(1)}
      >
        <Icon name="plus" size={18} />
      </button>
    </span>
  );
}
