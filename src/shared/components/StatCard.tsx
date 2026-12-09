import { Icon, type IconName } from './Icon';
import type { Tone } from './tone';

/** Indicador numérico com rótulo. Use dentro de `<dl className="stat-grid">`. */
export function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: IconName;
  tone: Tone;
}) {
  return (
    <div className="stat">
      <span className={`stat__icon tone-${tone}`}>
        <Icon name={icon} size={18} />
      </span>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
