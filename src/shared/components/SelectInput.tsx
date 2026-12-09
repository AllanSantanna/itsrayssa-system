import { useFieldControl } from '../forms/fieldContext';

export interface SelectOption<Value extends string> {
  value: Value;
  label: string;
}

/**
 * Controle oficial de escolha numa lista longa (ex.: escolher o aluno).
 * Usa a lista nativa do aparelho (no celular, a roleta do sistema). Único
 * lugar onde `<select>` é permitido. Até 5 opções curtas: `ChoiceGroup`.
 */
export function SelectInput<Value extends string>({
  name,
  options,
  value,
  defaultValue,
  onChange,
  placeholder,
  required = false,
}: {
  name?: string;
  options: readonly SelectOption<Value>[];
  value?: Value | '';
  defaultValue?: Value | '';
  onChange?: (value: Value) => void;
  /** Opção vazia inicial (ex.: “Selecione”), sem valor. */
  placeholder?: string;
  required?: boolean;
}) {
  const field = useFieldControl();
  return (
    <select
      className="control"
      name={name}
      value={value}
      defaultValue={defaultValue}
      required={required}
      {...field}
      onChange={onChange && ((event) => onChange(event.target.value as Value))}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
