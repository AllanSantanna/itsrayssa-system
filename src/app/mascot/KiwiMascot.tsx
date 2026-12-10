import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { Button } from '../../shared/components/Button';
import { AppLink } from '../AppLink';
import type { Route } from '../routes';
import { KiwiArt } from './KiwiArt';
import { mascotVisible, subscribeMascot } from './mascotPreference';

/** Um aviso do Kiwi, com o atalho para a tela que resolve a pendência. */
export interface MascotNotice {
  id: string;
  count: number;
  /** Ex.: "Você tem 2 notas fiscais a emitir." */
  text: string;
  /** Ex.: "Abrir Financeiro". */
  action: string;
  to: Route;
}

/** Pausa entre as caminhadas: o Kiwi fica parado a maior parte do tempo. */
const REST_MS = { min: 18_000, max: 30_000 };
/** Tempo para atravessar a faixa inteira (anda devagar). */
const CROSSING_MS = 5_000;

interface Walk {
  /** Posição na faixa, de 0 (esquerda) a 1 (direita). */
  x: number;
  facing: 'left' | 'right';
  walking: boolean;
  ms: number;
}

/**
 * Caminhada de tempos em tempos sobre a faixa. Parado quando o balão está
 * aberto, quando a aba não está visível ou quando o aparelho pede menos
 * movimento.
 */
function useWalk(enabled: boolean, paused: boolean): Walk {
  const [walk, setWalk] = useState<Walk>({
    x: 0.1,
    facing: 'right',
    walking: false,
    ms: 0,
  });
  const xRef = useRef(walk.x);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!enabled) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    let timer = 0;
    const rest = () => {
      const pause = REST_MS.min + Math.random() * (REST_MS.max - REST_MS.min);
      timer = window.setTimeout(step, pause);
    };
    const step = () => {
      if (pausedRef.current || document.hidden) return rest();
      const from = xRef.current;
      let to = Math.random();
      // Caminhadas curtas demais parecem tremidas: anda ao menos um terço.
      if (Math.abs(to - from) < 0.35)
        to = from < 0.5 ? Math.min(1, from + 0.5) : Math.max(0, from - 0.5);
      const ms = Math.round(Math.abs(to - from) * CROSSING_MS);
      xRef.current = to;
      setWalk({
        x: to,
        facing: to > from ? 'right' : 'left',
        walking: true,
        ms,
      });
      timer = window.setTimeout(() => {
        setWalk((current) => ({ ...current, walking: false }));
        rest();
      }, ms);
    };
    rest();
    return () => window.clearTimeout(timer);
  }, [enabled]);

  return walk;
}

/**
 * Kiwi, o mascote: mostra as pendências (ex.: notas fiscais a emitir) num
 * balão ao clicar. `walk` anda sobre a faixa de tema da lateral; `compact`
 * fica parado na barra superior do celular. Não substitui os contadores da
 * navegação, que continuam sendo o aviso principal.
 */
export function KiwiMascot({
  notices,
  variant,
}: {
  notices: readonly MascotNotice[];
  variant: 'walk' | 'compact';
}) {
  const visible = useSyncExternalStore(subscribeMascot, mascotVisible);
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const bubbleId = useId();
  const walk = useWalk(visible && variant === 'walk', open);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  if (!visible) return null;

  const total = notices.reduce((sum, notice) => sum + notice.count, 0);
  const label =
    total === 0
      ? 'Kiwi: nenhum aviso'
      : `Kiwi: ${total} ${total === 1 ? 'aviso' : 'avisos'}`;

  function close() {
    setOpen(false);
    buttonRef.current?.focus();
  }

  return (
    <div
      ref={rootRef}
      className={`kiwi-mascot kiwi-mascot--${variant}`}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={`kiwi${walk.walking ? ' kiwi--walking' : ''}`}
        data-facing={walk.facing}
        style={
          variant === 'walk'
            ? {
                left: `calc(${walk.x} * (100% - var(--kiwi-width)))`,
                transitionDuration: `${walk.ms}ms`,
              }
            : undefined
        }
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? bubbleId : undefined}
        title="Kiwi"
        onClick={() => setOpen((current) => !current)}
      >
        <KiwiArt />
        {total > 0 && (
          <span className="nav-count kiwi__badge" aria-hidden="true">
            {total}
          </span>
        )}
      </button>
      {open && (
        <div
          id={bubbleId}
          className="kiwi-bubble"
          role="region"
          aria-label="Avisos do Kiwi"
        >
          <p className="kiwi-bubble__title">Oi! Aqui é o Kiwi.</p>
          {notices.length === 0 ? (
            <p>Tudo em dia por aqui!</p>
          ) : (
            <ul className="kiwi-bubble__list">
              {notices.map((notice) => (
                <li key={notice.id}>
                  <p>{notice.text}</p>
                  <AppLink
                    to={notice.to}
                    className="button button--secondary"
                    onClick={() => setOpen(false)}
                  >
                    {notice.action}
                  </AppLink>
                </li>
              ))}
            </ul>
          )}
          <div className="kiwi-bubble__actions">
            <Button variant="text" onClick={close}>
              Fechar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
