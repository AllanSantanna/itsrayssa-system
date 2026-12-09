import { ActionButton } from '../../shared/components/ActionButton';
import { Icon } from '../../shared/components/Icon';
import { Modal } from '../../shared/components/Modal';
import { formatDate } from '../../shared/dates/civilDate';
import type { Release } from './releases';

/** Janela com as novidades de uma versão. Fecha pelo botão ou pelo Esc. */
export function WhatsNewDialog({
  release,
  onClose,
}: {
  release: Release;
  onClose: () => void;
}) {
  return (
    <Modal title={`Novidades da versão ${release.version}`} onClose={onClose}>
      <div className="whats-new">
        <p className="text-muted">Publicada em {formatDate(release.id)}.</p>
        {release.groups.map((group) => (
          <section key={group.title} aria-label={group.title}>
            <h3 className="whats-new__group">{group.title}</h3>
            <ul className="list">
              {group.items.map((item) => (
                <li key={item.id} className="list-row whats-new__item">
                  <span className="stat__icon tone-primary">
                    <Icon name={item.icon} size={18} />
                  </span>
                  <span className="list-row__main">
                    <span className="list-row__title">{item.title}</span>
                    <span className="whats-new__text">{item.description}</span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <div className="form-actions">
          <ActionButton icon="check" onClick={onClose}>
            Começar a usar
          </ActionButton>
        </div>
      </div>
    </Modal>
  );
}
