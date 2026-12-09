import type { ReactNode } from 'react';

/** ID do título da página; a navegação move o foco para ele. */
export const PAGE_TITLE_ID = 'page-title';

/** Título (h1), descrição curta, link de volta e ações da página. */
export function PageHeader({
  title,
  description,
  back,
  actions,
}: {
  title: string;
  description?: ReactNode;
  /** Link de volta (ex.: `AppLink` com `className="back-link"`). */
  back?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div className="page-header__text">
        {back}
        <h1 id={PAGE_TITLE_ID} tabIndex={-1}>
          {title}
        </h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
