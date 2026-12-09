import { createContext, useContext } from 'react';

/** Ligação entre o `Field` e o controle que ele contém. */
export const FieldContext = createContext<{
  controlId: string | undefined;
  hintId: string | undefined;
}>({ controlId: undefined, hintId: undefined });

/** `id` e `aria-describedby` que o controle deve usar dentro de um `Field`. */
export function useFieldControl() {
  const { controlId, hintId } = useContext(FieldContext);
  return { id: controlId, 'aria-describedby': hintId };
}
