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
import { useSeason } from '../seasons/seasonPreference';
import { KiwiArt } from './KiwiArt';
import {
  mascotMotion,
  mascotVisible,
  subscribeMascot,
  type MascotMotion,
} from './mascotPreference';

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

/** Pausa entre um comportamento e outro. */
const REST_MS = { min: 3_000, max: 7_000 };
/** Tempo para atravessar a faixa inteira (anda devagar). */
const CROSSING_MS = 6_000;
/** Duração das ações no lugar (iguais às animações de index.css). */
const ACTION_MS = { peck: 1_650, hop: 800, look: 1_200 } as const;

/** O que o Kiwi está fazendo; `idle` é parado, respirando. */
export type KiwiAction = 'idle' | 'walk' | 'peck' | 'look' | 'hop';

interface Behavior {
  /** Posição na faixa, de 0 (esquerda) a 1 (direita). */
  x: number;
  facing: 'left' | 'right';
  action: KiwiAction;
  /** Duração da caminhada atual, para a transição da posição. */
  walkMs: number;
}

/** Sorteia o próximo comportamento; sem espaço para andar, fica no lugar. */
function nextAction(canWalk: boolean): Exclude<KiwiAction, 'idle'> {
  const roll = Math.random();
  if (canWalk && roll < 0.4) return 'walk';
  const inPlace = canWalk ? (roll - 0.4) / 0.6 : roll;
  if (inPlace < 0.5) return 'peck';
  if (inPlace < 0.8) return 'look';
  return 'hop';
}

const opposite = (facing: Behavior['facing']) =>
  facing === 'left' ? 'right' : 'left';

/**
 * Comportamentos de tempos em tempos: andar (só na faixa da lateral), bicar
 * o chão, olhar para trás e pular. Fica parado com o balão aberto, com a aba
 * escondida ou quando o aparelho pede menos movimento (salvo se a pessoa
 * escolheu "Sempre animado", `motion` igual a `always`).
 */
function useKiwiBehavior(
  enabled: boolean,
  motion: MascotMotion,
  canWalk: boolean,
  paused: boolean,
): Behavior {
  const [behavior, setBehavior] = useState<Behavior>({
    x: 0.1,
    facing: 'right',
    action: 'idle',
    walkMs: 0,
  });
  const xRef = useRef(behavior.x);
  const pausedRef = useRef(paused);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    if (!enabled) return;
    if (
      motion === 'device' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    )
      return;
    let timer = 0;
    const settle = (
      ms: number,
      after: (current: Behavior) => Behavior = (current) => current,
    ) => {
      timer = window.setTimeout(() => {
        setBehavior((current) => ({ ...after(current), action: 'idle' }));
        rest();
      }, ms);
    };
    const rest = () => {
      const pause = REST_MS.min + Math.random() * (REST_MS.max - REST_MS.min);
      timer = window.setTimeout(step, pause);
    };
    const step = () => {
      if (pausedRef.current || document.hidden) return rest();
      const action = nextAction(canWalk);
      if (action === 'walk') {
        const from = xRef.current;
        let to = Math.random();
        // Caminhadas curtas demais parecem tremidas: anda ao menos um terço.
        if (Math.abs(to - from) < 0.35)
          to = from < 0.5 ? Math.min(1, from + 0.5) : Math.max(0, from - 0.5);
        const walkMs = Math.round(Math.abs(to - from) * CROSSING_MS);
        xRef.current = to;
        setBehavior({
          x: to,
          facing: to > from ? 'right' : 'left',
          action,
          walkMs,
        });
        return settle(walkMs);
      }
      if (action === 'look') {
        // Vira para o outro lado e, no fim, volta a olhar para a frente.
        setBehavior((current) => ({
          ...current,
          facing: opposite(current.facing),
          action,
        }));
        return settle(ACTION_MS.look, (current) => ({
          ...current,
          facing: opposite(current.facing),
        }));
      }
      setBehavior((current) => ({ ...current, action }));
      settle(ACTION_MS[action]);
    };
    rest();
    return () => window.clearTimeout(timer);
  }, [enabled, motion, canWalk]);

  return behavior;
}

/** Posição horizontal da cabeça no desenho, conforme o lado para onde olha. */
const HEAD_AT = { right: 0.66, left: 0.34 } as const;

/** Balão de HQ com exclamação sobre a cabeça: há pendências. Decorativo. */
function AlertBalloon() {
  return (
    <svg
      className="kiwi-alert"
      viewBox="0 0 30 30"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className="kiwi-alert__balloon"
        d="M15 2C8 2 3 6.5 3 12c0 4 2.6 7.3 6.5 8.8L8 28l6.6-5.4h.4c7 0 12-4.5 12-10.6S22 2 15 2Z"
      />
      <path className="kiwi-alert__mark" d="M15 6.5v7" />
      <circle className="kiwi-alert__dot" cx="15" cy="18" r="1.7" />
    </svg>
  );
}

/**
 * Kiwi, o mascote: mostra as pendências (ex.: notas fiscais a emitir) num
 * balão ao clicar. `walk` anda, bica o chão, olha e pula sobre a faixa de
 * tema da lateral; `compact` faz o mesmo no lugar, na barra superior do
 * celular. Não substitui os contadores da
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
  const motion = useSyncExternalStore(subscribeMascot, mascotMotion);
  const season = useSeason();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const bubbleId = useId();
  const behavior = useKiwiBehavior(visible, motion, variant === 'walk', open);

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
      // `always` libera as animações do Kiwi da regra de menos movimento.
      data-motion={motion}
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
        className="kiwi"
        data-action={behavior.action}
        data-facing={behavior.facing}
        style={
          variant === 'walk'
            ? {
                left: `calc(${behavior.x} * (100% - var(--kiwi-width)))`,
                transitionDuration: `${behavior.walkMs}ms`,
              }
            : undefined
        }
        aria-label={label}
        aria-expanded={open}
        aria-controls={open ? bubbleId : undefined}
        title="Kiwi"
        onClick={() => setOpen((current) => !current)}
      >
        <KiwiArt awake={total > 0} season={season} />
        {/* Aberto, o "!" vira o balão de fala abaixo. */}
        {total > 0 && !open && <AlertBalloon />}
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
          <svg
            className="kiwi-bubble__tail"
            viewBox="0 0 24 18"
            aria-hidden="true"
            focusable="false"
            // Na lateral, a ponta segue a cabeça do Kiwi onde ele parou.
            style={
              variant === 'walk'
                ? {
                    left: `calc(${behavior.x} * (100% - var(--kiwi-width)) + var(--kiwi-width) * ${HEAD_AT[behavior.facing]} - 12px)`,
                  }
                : undefined
            }
          >
            <path d="M1 0 12 17 22 0" />
          </svg>
        </div>
      )}
    </div>
  );
}
