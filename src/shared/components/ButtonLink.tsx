import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

/**
 * Link com aparência de botão secundário, para destinos externos (WhatsApp,
 * telefone, e-mail, caderno online). Links internos usam `AppLink`.
 * Destinos `http(s)` abrem em nova aba e avisam isso no nome acessível.
 */
export function ButtonLink({
  href,
  icon,
  children,
  label,
}: {
  href: string;
  icon?: IconName;
  children: ReactNode;
  /** Nome acessível completo, quando o texto visível é curto. */
  label?: string;
}) {
  const external = /^https?:\/\//.test(href);
  return (
    <a
      href={href}
      className="button button--secondary"
      aria-label={external && label ? `${label} (abre em nova aba)` : label}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {icon && <Icon name={icon} size={18} />}
      {children}
      {external && !label && (
        <span className="sr-only"> (abre em nova aba)</span>
      )}
    </a>
  );
}
