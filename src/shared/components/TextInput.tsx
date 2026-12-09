import type { ComponentPropsWithoutRef } from 'react';
import { useFieldControl } from '../forms/fieldContext';

type Props = Omit<
  ComponentPropsWithoutRef<'input'>,
  'className' | 'style' | 'type' | 'id'
> & {
  /** Tipos de texto; datas, números e dinheiro têm controles próprios. */
  type?: 'text' | 'email' | 'tel' | 'url' | 'search';
};

/** Campo de texto de uma linha. Use dentro de `Field`. */
export function TextInput({ type = 'text', ...props }: Props) {
  const field = useFieldControl();
  return <input {...props} {...field} type={type} className="control" />;
}
