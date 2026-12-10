import type { ReactNode } from 'react';
import { useSeason } from './seasonPreference';
import type { Season } from './seasons';

/*
 * Enfeites pequenos da época, além da faixa do alto e do acessório do Kiwi:
 * um no canto do cartão de boas-vindas do Início e outro no chão por onde o
 * Kiwi anda. Só decoram: ficam escondidos dos leitores de tela e não recebem
 * cliques. Cores nas classes `season-fill-*` (index.css).
 */

/** Árvore de Natal com estrela e bolinhas. */
function Tree() {
  return (
    <>
      <rect
        className="season-fill-wood"
        x="43"
        y="76"
        width="10"
        height="12"
        rx="1"
      />
      <path className="season-fill-green season-outline" d="M48 46 72 80H24Z" />
      <path className="season-fill-green season-outline" d="M48 30 67 60H29Z" />
      <path className="season-fill-green season-outline" d="M48 16 62 40H34Z" />
      <path
        className="season-fill-gold season-outline"
        d="m48 5 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z"
      />
      <circle className="season-fill-red" cx="42" cy="34" r="2.6" />
      <circle className="season-fill-gold" cx="54" cy="52" r="2.6" />
      <circle className="season-fill-blue" cx="40" cy="62" r="2.6" />
      <circle className="season-fill-red" cx="58" cy="72" r="2.6" />
      <circle className="season-fill-gold" cx="36" cy="75" r="2.6" />
    </>
  );
}

/** Máscara de Carnaval com plumas e confetes. */
function Mask() {
  return (
    <>
      <path
        className="season-fill-magenta"
        d="M26 46Q14 30 18 10 26 28 32 42Z"
      />
      <path className="season-fill-teal" d="M32 42Q28 22 38 6 38 26 38 40Z" />
      <path
        className="season-fill-purple season-mask-edge"
        d="M14 50Q24 38 48 46 72 38 82 50 78 70 60 68 52 66 48 60 44 66 36 68 18 70 14 50Z"
      />
      <ellipse className="season-mask-hole" cx="33" cy="55" rx="8" ry="5" />
      <ellipse className="season-mask-hole" cx="63" cy="55" rx="8" ry="5" />
      <circle className="season-fill-gold" cx="76" cy="24" r="3" />
      <rect
        className="season-fill-teal"
        x="64"
        y="12"
        width="6"
        height="4"
        rx="1"
        transform="rotate(30 67 14)"
      />
      <circle className="season-fill-magenta" cx="84" cy="80" r="2.6" />
      <rect
        className="season-fill-gold"
        x="20"
        y="80"
        width="6"
        height="4"
        rx="1"
        transform="rotate(-20 23 82)"
      />
    </>
  );
}

/** Ovos de Páscoa sobre a grama. */
function EggNest() {
  const eggs = [
    [30, 62, 'pink'],
    [66, 62, 'lilac'],
    [48, 56, 'mint'],
  ] as const;
  return (
    <>
      {eggs.map(([x, y, color]) => (
        <g key={x}>
          <ellipse
            className={`season-fill-${color} season-outline`}
            cx={x}
            cy={y}
            rx="13"
            ry="17"
          />
          <path
            className="season-egg-stripe season-egg-stripe--wide"
            d={`M${x - 12} ${y}l4-3.5 4 3.5 4-3.5 4 3.5 4-3.5 4 3.5`}
          />
        </g>
      ))}
      <path
        className="season-fill-green"
        d="M10 86Q14 72 18 80 22 68 27 79 32 70 36 80 42 68 47 79 52 70 57 80 62 68 67 79 72 70 77 80 82 72 86 86Z"
      />
    </>
  );
}

/** Balão junino de papel, com listras. */
function PaperBalloon() {
  return (
    <>
      <path
        className="season-fill-red season-outline"
        d="M48 6 74 34 60 74H36L22 34Z"
      />
      <path className="season-fill-gold" d="M48 6 61 20H35Z" />
      <path className="season-fill-blue" d="M28 40H68L65 48H31Z" />
      <path className="season-fill-green" d="M34 62H62L60 68H36Z" />
      <rect
        className="season-fill-wood"
        x="40"
        y="74"
        width="16"
        height="6"
        rx="1"
      />
      <path
        className="season-fill-orange"
        d="M48 92Q41 86 46 80 48 84 50 80 55 86 48 92Z"
      />
    </>
  );
}

const ORNAMENTS: Record<Season, () => ReactNode> = {
  christmas: Tree,
  carnival: Mask,
  easter: EggNest,
  saojoao: PaperBalloon,
};

/** Enfeite no canto do cartão de boas-vindas. */
export function SeasonOrnament() {
  const season = useSeason();
  if (!season) return null;
  return (
    <svg
      className="season-ornament"
      data-season={season}
      viewBox="0 0 96 96"
      aria-hidden="true"
      focusable="false"
    >
      {ORNAMENTS[season]()}
    </svg>
  );
}

/** Presentes embrulhados com laço. */
function Presents() {
  return (
    <>
      <rect
        className="season-fill-red season-outline"
        x="4"
        y="10"
        width="18"
        height="14"
        rx="1"
      />
      <path className="season-fill-gold" d="M11.5 10h3v14h-3ZM4 15.5h18v3H4Z" />
      <path className="season-ribbon" d="M13 10q-5-5-6 0M13 10q5-5 6 0" />
      <rect
        className="season-fill-green season-outline"
        x="24"
        y="15"
        width="13"
        height="9"
        rx="1"
      />
      <path className="season-fill-red" d="M29.3 15h2.4v9h-2.4Z" />
    </>
  );
}

/** Confetes e uma serpentina enrolada no chão. */
function FloorConfetti() {
  const confetti = [
    [6, 21, 'gold'],
    [14, 17, 'magenta'],
    [22, 22, 'teal'],
    [44, 21, 'purple'],
    [52, 18, 'gold'],
  ] as const;
  return (
    <>
      <path
        className="season-streamer"
        d="M28 22c4-8 10-8 9-3s-7 4-5-1 9-6 10 0"
      />
      {confetti.map(([x, y, color]) => (
        <circle
          key={x}
          className={`season-fill-${color}`}
          cx={x}
          cy={y}
          r="1.5"
        />
      ))}
    </>
  );
}

/** Três ovinhos escondidos na grama. */
function FloorEggs() {
  const eggs = [
    [10, 'pink'],
    [22, 'yellow'],
    [34, 'mint'],
  ] as const;
  return (
    <>
      {eggs.map(([x, color]) => (
        <ellipse
          key={x}
          className={`season-fill-${color} season-outline`}
          cx={x}
          cy="18"
          rx="4.5"
          ry="6"
        />
      ))}
      <path
        className="season-fill-green"
        d="M2 24q2-6 4-2 2-6 4-1 2-6 4-1 2-6 4-1 2-6 4-1 2-6 4-1 2-6 4-1 2-6 4-1 2-5 4 1Z"
      />
    </>
  );
}

/** Fogueirinha de São João. */
function Bonfire() {
  return (
    <>
      <path
        className="season-fill-red"
        d="M20 20Q11 13 17 4 18 10 21 8 23 2 27 0 26 8 30 9 34 13 28 20Z"
      />
      <path
        className="season-fill-orange"
        d="M21 20Q16 15 20 9 21 13 23 12 25 8 27 6 26 12 29 14 30 18 27 20Z"
      />
      <path
        className="season-fill-gold"
        d="M22.5 20q-2-3 1-6 0 2 1.6 2 .8-1.5 1.4-2.4 1.6 3.4-.5 6.4Z"
      />
      <rect
        className="season-fill-wood"
        x="12"
        y="19"
        width="24"
        height="4"
        rx="2"
        transform="rotate(-10 24 21)"
      />
      <rect
        className="season-fill-wood"
        x="12"
        y="19"
        width="24"
        height="4"
        rx="2"
        transform="rotate(10 24 21)"
      />
    </>
  );
}

const GROUNDS: Record<Season, () => ReactNode> = {
  christmas: Presents,
  carnival: FloorConfetti,
  easter: FloorEggs,
  saojoao: Bonfire,
};

/** Enfeite no chão da faixa do Kiwi, na lateral. */
export function SeasonGround() {
  const season = useSeason();
  if (!season) return null;
  return (
    <svg
      className="season-ground"
      data-season={season}
      viewBox="0 0 60 26"
      aria-hidden="true"
      focusable="false"
    >
      {GROUNDS[season]()}
    </svg>
  );
}
