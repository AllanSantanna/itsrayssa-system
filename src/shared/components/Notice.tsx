import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

const icons: Record<Tone, IconName> = {
  info: 'info',
  success: 'check',
  warning: 'alert',
  error: 'alert',
};

type Tone = 'info' | 'success' | 'warning' | 'error';

/**
 * Aviso com ícone e texto (o estado nunca depende só da cor).
 * `live`: anuncia a mudança a leitores de tela; erros usam `alert`.
 */
export function Notice({
  tone = 'info',
  live = false,
  children,
}: {
  tone?: Tone;
  live?: boolean;
  children: ReactNode;
}) {
  const role = !live ? undefined : tone === 'error' ? 'alert' : 'status';
  return (
    <div className={`notice notice--${tone}`} role={role}>
      <Icon name={icons[tone]} size={18} />
      <div className="notice__body">{children}</div>
    </div>
  );
}
