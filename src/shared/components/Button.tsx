import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Props = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'className' | 'style'
> & {
  children: ReactNode;
  /** `secondary`: ação alternativa; `danger`: irreversível; `text`: discreta. */
  variant?: 'secondary' | 'danger' | 'text';
  icon?: IconName;
};

/** Botões que não são a ação principal da tela (essa usa ActionButton). */
export function Button({
  children,
  variant = 'secondary',
  icon,
  type = 'button',
  ...props
}: Props) {
  return (
    <button {...props} type={type} className={`button button--${variant}`}>
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}
