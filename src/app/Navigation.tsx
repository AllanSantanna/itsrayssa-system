import { Icon } from '../shared/components/Icon';
import { ThemeToggle } from '../shared/theme/ThemeToggle';
import { AppLink } from './AppLink';
import { KiwiMascot, type MascotNotice } from './mascot/KiwiMascot';
import { SeasonGround } from './seasons/SeasonArt';
import { useNavigation } from './navigationContext';
import {
  APP_NAME,
  SECTIONS,
  sectionOf,
  type Route,
  type SectionId,
} from './routes';

/** Contador de pendências ao lado de uma seção, com o texto para leitores. */
export interface NavAlert {
  count: number;
  /** Ex.: "3 notas fiscais a emitir". */
  label: string;
}

/**
 * Logo de balões de chat, igual ao do site itsrayssarocha. Decorativo: o nome
 * ao lado identifica a marca. As cores vêm dos tokens `--color-logo-*`.
 */
function BrandMark() {
  return (
    <span className="brand__mark" aria-hidden="true">
      <svg viewBox="0 0 40 40" fill="none" focusable="false">
        <path
          className="brand__chat-secondary"
          d="M21 3h9a8 8 0 0 1 8 8v14l-6-4H21a8 8 0 0 1-8-8v-2a8 8 0 0 1 8-8Z"
        />
        <path
          className="brand__chat-primary"
          d="M10 10h14a8 8 0 0 1 8 8v6a8 8 0 0 1-8 8H12l-10 6V18a8 8 0 0 1 8-8Z"
        />
        <path className="brand__chat-lines" d="M11 19h12M11 25h8" />
      </svg>
    </span>
  );
}

function Brand() {
  return (
    <AppLink
      to={{ name: 'home' }}
      className="brand"
      aria-label={`${APP_NAME}, Início`}
    >
      <BrandMark />
      <span className="brand__text">
        ItsRayssa
        <small>Aulas de inglês</small>
      </span>
    </AppLink>
  );
}

type NavAlerts = Partial<Record<SectionId, NavAlert>>;

/** Tela de entrada de cada seção da navegação. */
function sectionRoute(id: SectionId): Route {
  return id === 'billing' ? { name: 'billing', month: null } : { name: id };
}

/** Os contadores da navegação viram avisos do Kiwi, na ordem das seções. */
function noticesOf(alerts: NavAlerts): MascotNotice[] {
  return SECTIONS.flatMap((section) => {
    const alert = alerts[section.id];
    if (!alert || alert.count === 0) return [];
    return [
      {
        id: section.id,
        count: alert.count,
        text: `Você tem ${alert.label}.`,
        action: `Abrir ${section.label}`,
        to: sectionRoute(section.id),
      },
    ];
  });
}

/**
 * Barra superior do celular e tablet: marca, Kiwi (parado) e botão de tema.
 * Com `alerts` nulo (dados ainda carregando), o Kiwi não aparece.
 */
export function TopBar({ alerts }: { alerts: NavAlerts | null }) {
  return (
    <header className="topbar">
      <Brand />
      <div className="topbar__actions">
        {alerts && <KiwiMascot notices={noticesOf(alerts)} variant="compact" />}
        <ThemeToggle />
      </div>
    </header>
  );
}

/**
 * Navegação principal: barra inferior até 1023 px e lateral a partir de
 * 1024 px (com marca, Kiwi e botão de tema). As duas usam os mesmos links.
 */
export function Navigation({ alerts = {} }: { alerts?: NavAlerts }) {
  const { route } = useNavigation();
  const current = sectionOf(route);
  const links = (compact: boolean) => (
    <ul>
      {SECTIONS.map((section) => (
        <li key={section.id}>
          <AppLink
            to={sectionRoute(section.id)}
            aria-current={section.id === current ? 'page' : undefined}
          >
            <span className="nav-icon">
              <Icon name={section.icon} />
              {(alerts[section.id]?.count ?? 0) > 0 && (
                <span className="nav-count" aria-hidden="true">
                  {alerts[section.id]?.count}
                </span>
              )}
            </span>
            {compact ? section.short : section.label}
            {(alerts[section.id]?.count ?? 0) > 0 && (
              <span className="sr-only">: {alerts[section.id]?.label}</span>
            )}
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
        <div className="sidebar__bottom">
          {/* O Kiwi anda em cima da faixa de tema, com o enfeite da época
              no chão. */}
          <div className="sidebar__stage">
            <SeasonGround />
            <KiwiMascot notices={noticesOf(alerts)} variant="walk" />
          </div>
          <div className="sidebar__footer">
            <span className="text-muted">Tema</span>
            <ThemeToggle />
          </div>
        </div>
      </aside>
      <nav className="bottom-nav" aria-label="Principal">
        {links(true)}
      </nav>
    </>
  );
}
