import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

type Props = Omit<
  ComponentPropsWithRef<'button'>,
  'children' | 'className' | 'style'
> & {
  children: ReactNode;
  icon?: IconName;
};

/**
 * Ação principal da tela, com tamanho único (160 × 44 px). Não aceita
 * `className` nem `style`: variações exigem evoluir o componente.
 * Usa `type="button"` por padrão; formulários passam `type="submit"`.
 */
export function ActionButton({
  children,
  icon,
  type = 'button',
  ...props
}: Props) {
  return (
    <button {...props} type={type} className="action-button">
      {icon && <Icon name={icon} size={18} />}
      {children}
    </button>
  );
}
