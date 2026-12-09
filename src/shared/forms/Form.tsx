import { useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { FieldError } from './formReaders';

type SubmitResult = string | null | void;

/**
 * Formulário com validação centralizada. `onSubmit` lê o `FormData`; um
 * `FieldError` marca o campo (aria-invalid + descrição do erro) e o foca.
 * Uma mensagem retornada aparece como erro geral. Enquanto a gravação
 * assíncrona não termina, o formulário não é reenviado.
 */
export function Form({
  label,
  onSubmit,
  children,
}: {
  label: string;
  onSubmit: (data: FormData) => SubmitResult | Promise<SubmitResult>;
  children: ReactNode;
}) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const errorId = `${useId()}-error`;
  const marked = useRef<HTMLElement | null>(null);

  function unmark() {
    const field = marked.current;
    if (!field) return;
    field.removeAttribute('aria-invalid');
    const rest = (field.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter((id) => id && id !== errorId)
      .join(' ');
    if (rest) field.setAttribute('aria-describedby', rest);
    else field.removeAttribute('aria-describedby');
    marked.current = null;
  }

  function mark(form: HTMLFormElement, name: string) {
    const named = form.elements.namedItem(name);
    let field = named instanceof HTMLElement ? named : null;
    // Campos com máscara guardam o valor num input oculto: marca o visível.
    if (field instanceof HTMLInputElement && field.type === 'hidden')
      field =
        field
          .closest('.field')
          ?.querySelector<HTMLElement>('input:not([type="hidden"])') ?? null;
    if (!field) return;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute(
      'aria-describedby',
      [field.getAttribute('aria-describedby'), errorId]
        .filter(Boolean)
        .join(' '),
    );
    field.focus();
    marked.current = field;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    unmark();
    setError('');
    setBusy(true);
    try {
      setError((await onSubmit(new FormData(form))) ?? '');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Verifique os campos.');
      if (cause instanceof FieldError) mark(form, cause.field);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="form"
      aria-label={label}
      aria-busy={busy || undefined}
      noValidate
      onSubmit={(event) => void submit(event)}
    >
      {children}
      {error && (
        <p id={errorId} role="alert" className="form-error">
          {error}
        </p>
      )}
    </form>
  );
}
