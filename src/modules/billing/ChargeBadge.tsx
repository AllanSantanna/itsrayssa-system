import { Badge } from '../../shared/components/Badge';
import type { Charge } from './model';

/** Situação da mensalidade em texto e cor: Pago, A vencer ou Atrasado. */
export function ChargeBadge({ charge }: { charge: Charge }) {
  if (charge.status === 'paid')
    return (
      <Badge tone="success" icon="check">
        Pago
      </Badge>
    );
  if (charge.status === 'late')
    return (
      <Badge tone="error" icon="alert">
        Atrasado
      </Badge>
    );
  return (
    <Badge tone="warning" icon="clock">
      A vencer
    </Badge>
  );
}
