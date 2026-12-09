import type { ComponentPropsWithoutRef } from 'react';
import { useFieldControl } from '../forms/fieldContext';

type Props = Omit<
  ComponentPropsWithoutRef<'textarea'>,
  'className' | 'style' | 'id'
>;

/** Texto longo (o que foi visto, observações). Use dentro de `Field`. */
export function TextArea({ rows = 3, ...props }: Props) {
  const field = useFieldControl();
  return <textarea {...props} {...field} rows={rows} className="control" />;
}
