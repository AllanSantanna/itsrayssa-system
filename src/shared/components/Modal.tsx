import { useEffect, useId, useRef, type ReactNode } from 'react';

/**
 * Janela modal nativa com título. Foca o primeiro campo (ou botão), Esc
 * fecha e o foco volta para quem abriu.
 */
export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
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
    element
      .querySelector<HTMLElement>('input:not([type="hidden"]), button')
      ?.focus({ preventScroll: true });
    // O showModal do navegador também foca e rola; uma janela longa (como as
    // novidades) deve abrir pelo título.
    element.scrollTop = 0;
    return () => {
      if (typeof element.close === 'function' && element.open) element.close();
      if (opener?.isConnected) opener.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={titleId}>{title}</h2>
      {children}
    </dialog>
  );
}
