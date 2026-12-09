import type { ReactNode } from 'react';
import { Icon } from './Icon';

/** Controle oficial de sim/não (ex.: "Precisa de nota fiscal"). */
export function Checkbox({
  name,
  label,
  description,
  checked,
  defaultChecked,
  onChange,
  value = 'on',
}: {
  name?: string;
  label: ReactNode;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onChange?: (checked: boolean) => void;
  value?: string;
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        name={name}
        value={value}
        checked={checked}
        defaultChecked={defaultChecked}
        onChange={(event) => onChange?.(event.target.checked)}
      />
      <span className="check__box">
        <Icon name="check" size={16} />
      </span>
      <span className="check__text">
        {label}
        {description && <small>{description}</small>}
      </span>
    </label>
  );
}
