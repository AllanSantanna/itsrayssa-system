import { Icon, type IconName } from './Icon';
import type { Tone } from './tone';

/** Selo curto de situação. O texto sempre descreve o estado (não só a cor). */
export function Badge({
  tone,
  icon,
  children,
}: {
  tone: Tone;
  icon?: IconName;
  children: string;
}) {
  return (
    <span className={`badge tone-${tone}`}>
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}
