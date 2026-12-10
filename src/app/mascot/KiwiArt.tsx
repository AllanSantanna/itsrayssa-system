import type { Season } from '../seasons/seasons';

/** Gorro de Papai Noel, com a ponta caída para trás. */
function SantaHat() {
  return (
    <g className="kiwi-art__season">
      <path
        className="season-fill-red season-outline"
        d="M34 5C34 -1 39 -3 43 -1.5 46 0 47 3 46.5 5Z"
      />
      <path
        className="season-fill-red season-outline"
        d="M38 -1.8Q32 -2.5 29.5 3.2L31.4 4Q33.5 0.5 38.5 1Z"
      />
      <circle
        className="season-fill-white season-outline"
        cx="29.6"
        cy="4.4"
        r="1.9"
      />
      <rect
        className="season-fill-white season-outline"
        x="33"
        y="3.4"
        width="14.5"
        height="3.2"
        rx="1.6"
      />
    </g>
  );
}

/** Chapéu de palha de São João, com remendo. */
function StrawHat() {
  return (
    <g className="kiwi-art__season">
      <path
        className="season-fill-straw season-outline"
        d="M35.5 4.8Q35.5 -1.6 40 -1.6 44.5 -1.6 44.5 4.8Z"
      />
      <path className="season-fill-red" d="M35.6 2.6H44.4V4.4H35.6Z" />
      <rect className="season-fill-blue" x="41" y="-0.4" width="2" height="2" />
      <ellipse
        className="season-fill-straw season-outline"
        cx="40"
        cy="5"
        rx="9.5"
        ry="1.9"
      />
    </g>
  );
}

/** Orelhas de coelho da Páscoa. */
function BunnyEars() {
  return (
    <g className="kiwi-art__season">
      {[
        [37, -12],
        [43.5, 14],
      ].map(([x = 0, angle = 0]) => (
        <g key={x} transform={`rotate(${angle} ${x} 5)`}>
          <ellipse
            className="season-fill-white season-outline"
            cx={x}
            cy="-0.4"
            rx="2.4"
            ry="5.4"
          />
          <ellipse
            className="season-fill-pink"
            cx={x}
            cy="0"
            rx="1.1"
            ry="3.8"
          />
        </g>
      ))}
    </g>
  );
}

/** Máscara de Carnaval com pluma; o olho continua aparecendo por cima. */
function CarnivalMask() {
  return (
    <g className="kiwi-art__season">
      <path
        className="season-fill-magenta"
        d="M36.6 9Q32.5 6 32 1.2Q35 5 37.6 8Z"
      />
      <path
        className="season-fill-purple season-mask-edge"
        d="M35.4 9.6Q37.5 7.4 41 8.4 44.5 7.4 46.6 9.6 45.6 13.2 41 12.6 36.4 13.2 35.4 9.6Z"
      />
    </g>
  );
}

/**
 * Desenho do Kiwi, o mascote, inspirado no kiwi do logo Inglês com Rayssa.
 * Decorativo: quem o usa dá o nome acessível. Olha para a direita; as cores
 * vêm dos tokens `--color-kiwi-*` e os movimentos, do `data-action` do botão
 * (ver index.css). `awake`: olhos abertos (há pendências); sem isso, fechados
 * e sorridentes (tudo em dia). `season`: enfeite da época (gorro no Natal,
 * máscara no Carnaval, orelhas na Páscoa, chapéu de palha no São João), que
 * substitui o capelo, salvo no Carnaval.
 */
export function KiwiArt({
  awake,
  season = null,
}: {
  awake: boolean;
  season?: Season | null;
}) {
  const cap = season === null || season === 'carnival';
  return (
    <svg
      className="kiwi-art"
      viewBox="-1 -2 61 46"
      aria-hidden="true"
      focusable="false"
    >
      <path className="kiwi-art__leg" d="M20 36v5h-3M20 41h3" />
      <path
        className="kiwi-art__leg kiwi-art__leg--back"
        d="M28 36v5h-3M28 41h3"
      />
      <g className="kiwi-art__bird">
        <path
          className="kiwi-art__body"
          d="M6 28c0-9 7-15 17-15 3 0 6-1 8-4 2-3 5-5 9-5 5 0 8 4 8 9 0 3-1 5-3 7-1 9-9 16-20 16C13 36 6 34 6 28Z"
        />
        <path
          className="kiwi-art__feathers"
          d="M13 25q2 2 4 1M18 30q2 2 4 1M11 31q2 2 4 1M25 26q2 2 4 1"
        />
        <path className="kiwi-art__beak" d="M46 13q6 4 9 11" />
        {season === 'carnival' && <CarnivalMask />}
        {awake ? (
          <g className="kiwi-art__eye-open">
            <circle className="kiwi-art__pupil" cx="41" cy="10.4" r="2" />
            <circle className="kiwi-art__shine" cx="41.8" cy="9.6" r="0.7" />
          </g>
        ) : (
          <path className="kiwi-art__eye" d="M39 11q2-2 4 0" />
        )}
        <ellipse
          className="kiwi-art__cheek"
          cx="43"
          cy="15.5"
          rx="2"
          ry="1.2"
        />
        {cap && (
          <>
            <path
              className="kiwi-art__cap-base"
              d="M34 6.5v-2l6-1 6 1v2q-6 3-12 0Z"
            />
            <path className="kiwi-art__cap" d="M30 3l10-3.5 10 3.5-10 4Z" />
            {/* No Carnaval, a borla cruzaria a máscara. */}
            {season !== 'carnival' && (
              <>
                <path className="kiwi-art__tassel" d="M40 3l7 2.5v5" />
                <circle
                  className="kiwi-art__tassel-end"
                  cx="47"
                  cy="11"
                  r="1.3"
                />
              </>
            )}
          </>
        )}
        {season === 'christmas' && <SantaHat />}
        {season === 'saojoao' && <StrawHat />}
        {season === 'easter' && <BunnyEars />}
      </g>
    </svg>
  );
}
