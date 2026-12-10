import { useId, type ReactNode } from 'react';
import { useSeason } from './seasonPreference';
import type { Season } from './seasons';

/** Largura e altura de uma repetição do enfeite (duas curvas do fio). */
const TILE = { width: 112, height: 24 } as const;
/** Pontos onde os enfeites ficam pendurados, um por cor. */
const HANGERS = [14, 42, 70, 98] as const;

/** Altura do fio em `x`: duas curvas iguais, de 2 a 6 px de caimento. */
function wireY(x: number): number {
  const u = (x % 56) / 56;
  return 2 + 16 * u * (1 - u);
}

const WIRE = 'M0 2Q28 10 56 2Q84 10 112 2';

function Wire() {
  return <path className="season-wire" d={WIRE} />;
}

/** Pisca-pisca: lâmpadas nas quatro cores. */
function Lights() {
  const colors = ['red', 'gold', 'green', 'blue'] as const;
  return (
    <>
      <Wire />
      {HANGERS.map((x, index) => {
        const y = wireY(x);
        return (
          <g key={x}>
            <rect
              className="season-fill-socket"
              x={x - 1.5}
              y={y - 0.5}
              width="3"
              height="3"
              rx="0.6"
            />
            <ellipse
              className={`season-fill-${colors[index]} season-outline`}
              cx={x}
              cy={y + 6}
              rx="2.6"
              ry="3.6"
            />
          </g>
        );
      })}
    </>
  );
}

/** Bandeirinhas de festa junina, com o recorte em V. */
function Flags() {
  const colors = ['red', 'gold', 'blue', 'green'] as const;
  return (
    <>
      <Wire />
      {HANGERS.map((x, index) => {
        const left = wireY(x - 7);
        const right = wireY(x + 7);
        return (
          <path
            key={x}
            className={`season-fill-${colors[index]}`}
            d={`M${x - 7} ${left}L${x + 7} ${right}V${right + 13}L${x} ${(left + right) / 2 + 8}L${x - 7} ${left + 13}Z`}
          />
        );
      })}
    </>
  );
}

/** Serpentina e confetes. */
function Confetti() {
  const confetti = [
    [8, 18, 'gold'],
    [22, 11, 'purple'],
    [38, 20, 'teal'],
    [52, 9, 'gold'],
    [64, 18, 'magenta'],
    [79, 12, 'teal'],
    [93, 20, 'purple'],
    [106, 10, 'magenta'],
  ] as const;
  return (
    <>
      <path
        className="season-streamer"
        d="M0 4C9 0 19 0 28 4S47 8 56 4 75 0 84 4 103 8 112 4"
      />
      {confetti.map(([x, y, color], index) =>
        index % 2 === 0 ? (
          <circle
            key={x}
            className={`season-fill-${color}`}
            cx={x}
            cy={y}
            r="1.5"
          />
        ) : (
          <rect
            key={x}
            className={`season-fill-${color}`}
            x={x - 1.5}
            y={y - 1}
            width="3"
            height="2"
            rx="0.4"
            transform={`rotate(${index * 25} ${x} ${y})`}
          />
        ),
      )}
    </>
  );
}

/** Ovinhos de Páscoa pendurados, com uma faixa em zigue-zague. */
function Eggs() {
  const colors = ['pink', 'mint', 'lilac', 'yellow'] as const;
  return (
    <>
      <Wire />
      {HANGERS.map((x, index) => {
        const y = wireY(x);
        return (
          <g key={x}>
            <path className="season-wire" d={`M${x} ${y}v2.6`} />
            <ellipse
              className={`season-fill-${colors[index]} season-outline`}
              cx={x}
              cy={y + 8}
              rx="4"
              ry="5.4"
            />
            <path
              className="season-egg-stripe"
              d={`M${x - 3.6} ${y + 8}l1.8-1.4 1.8 1.4 1.8-1.4 1.8 1.4`}
            />
          </g>
        );
      })}
    </>
  );
}

const TILES: Record<Season, () => ReactNode> = {
  christmas: Lights,
  carnival: Confetti,
  easter: Eggs,
  saojoao: Flags,
};

/**
 * Faixa decorativa no alto do conteúdo durante as épocas festivas
 * (ver seasons.ts). Só enfeita: fica escondida dos leitores de tela e não
 * recebe cliques.
 */
export function SeasonGarland() {
  const season = useSeason();
  const id = `garland-${useId().replace(/[^\w-]/g, '')}`;
  if (!season) return null;
  return (
    <div className="season-garland" data-season={season} aria-hidden="true">
      <svg width="100%" height={TILE.height} focusable="false">
        <defs>
          <pattern
            id={id}
            width={TILE.width}
            height={TILE.height}
            patternUnits="userSpaceOnUse"
          >
            {TILES[season]()}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </div>
  );
}
