import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from './Button';

/**
 * Confirmação de ação irreversível (excluir, substituir dados). Modal
 * nativo: foco inicial em “Cancelar” (opção segura), Esc cancela e o foco
 * volta para quem abriu. Enquanto `onConfirm` executa, nada fecha.
 */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  /** Consequência da ação, em texto claro. */
  children: ReactNode;
  confirmLabel: string;
  onConfirm: () => Promise<unknown> | unknown;
  onCancel: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const opener =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    if (typeof element.showModal === 'function') element.showModal();
    else element.setAttribute('open', '');
    cancel.current?.focus();
    return () => {
      if (typeof element.close === 'function' && element.open) element.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);

  async function confirm() {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby={titleId}
      aria-busy={busy || undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onCancel();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
      <div className="form-actions">
        <Button variant="danger" disabled={busy} onClick={() => void confirm()}>
          {busy ? 'Aguarde…' : confirmLabel}
        </Button>
        <Button ref={cancel} disabled={busy} onClick={onCancel}>
          Cancelar
        </Button>
      </div>
    </dialog>
  );
}
