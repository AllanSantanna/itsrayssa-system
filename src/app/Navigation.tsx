import { Icon } from '../shared/components/Icon';
import { ThemeToggle } from '../shared/theme/ThemeToggle';
import { AppLink } from './AppLink';
import { useNavigation } from './navigation';
import { APP_NAME, SECTIONS, sectionOf } from './routes';

function Brand() {
  return (
    <AppLink
      to={{ name: 'home' }}
      className="brand"
      aria-label={`${APP_NAME}, Início`}
    >
      <span className="brand__mark">
        <Icon name="monogram" size={20} />
      </span>
      <span className="brand__text">
        ItsRayssa
        <small>Aulas de inglês</small>
      </span>
    </AppLink>
  );
}

/** Barra superior do celular e tablet: marca e botão de tema. */
export function TopBar() {
  return (
    <header className="topbar">
      <Brand />
      <ThemeToggle />
    </header>
  );
}

/**
 * Navegação principal: barra inferior até 1023 px e lateral a partir de
 * 1024 px (com marca e botão de tema). As duas usam os mesmos links.
 */
export function Navigation() {
  const { route } = useNavigation();
  const current = sectionOf(route);
  const links = (compact: boolean) => (
    <ul>
      {SECTIONS.map((section) => (
        <li key={section.id}>
          <AppLink
            to={
              section.id === 'billing'
                ? { name: 'billing', month: null }
                : { name: section.id }
            }
            aria-current={section.id === current ? 'page' : undefined}
          >
            <span className="nav-icon">
              <Icon name={section.icon} />
            </span>
            {compact ? section.short : section.label}
          </AppLink>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <aside className="sidebar">
        <Brand />
        <nav aria-label="Principal">{links(false)}</nav>
        <div className="sidebar__footer">
          <span className="text-muted">Tema</span>
          <ThemeToggle />
        </div>
      </aside>
      <nav className="bottom-nav" aria-label="Principal">
        {links(true)}
      </nav>
    </>
  );
}
