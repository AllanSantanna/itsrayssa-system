import { useId } from 'react';

/**
 * Controle oficial para escolher uma entre até 5 opções curtas, todas
 * visíveis (tipo de aula, desempenho). Botões de rádio em forma de pílula:
 * setas do teclado mudam a opção e o valor vai no `FormData`.
 */
export function ChoiceGroup<Value extends string>({
  legend,
  name,
  options,
  value,
  defaultValue,
  onChange,
}: {
  legend: string;
  name: string;
  options: readonly { value: Value; label: string }[];
  value?: Value | null;
  defaultValue?: Value | null;
  onChange?: (value: Value) => void;
}) {
  const id = useId();
  return (
    <fieldset className="choice-group">
      <legend>{legend}</legend>
      <div className="choice-group__options">
        {options.map((option) => (
          <label className="choice" key={option.value}>
            <input
              type="radio"
              name={name}
              id={`${id}-${option.value}`}
              value={option.value}
              {...(value !== undefined
                ? { checked: value === option.value }
                : { defaultChecked: defaultValue === option.value })}
              onChange={() => onChange?.(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
