import { Icon } from './Icon';

/** Busca com ícone. O rótulo fica oculto visualmente, mas é lido. */
export function SearchInput({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="search">
      <Icon name="search" size={18} />
      <input
        type="search"
        className="control"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
