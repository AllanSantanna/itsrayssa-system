import { useId, type ReactNode } from 'react';
import { FieldContext } from './fieldContext';

/**
 * Rótulo visível + controle + dica opcional. O rótulo aponta para o
 * controle (`htmlFor`/`id`) e a dica fica fora dele, associada por
 * `aria-describedby`: o nome acessível do campo é só o rótulo.
 */
export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  const controlId = useId();
  const hintId = `${controlId}-hint`;
  return (
    <FieldContext value={{ controlId, hintId: hint ? hintId : undefined }}>
      <div className="field">
        <label className="field__label" htmlFor={controlId}>
          {label}
        </label>
        {children}
        {hint && (
          <span id={hintId} className="field__hint">
            {hint}
          </span>
        )}
      </div>
    </FieldContext>
  );
}
