/**
 * Desenho do Kiwi, o mascote, inspirado no kiwi do logo Inglês com Rayssa.
 * Decorativo: quem o usa dá o nome acessível. Olha para a direita; as cores
 * vêm dos tokens `--color-kiwi-*` e os movimentos, do `data-action` do botão
 * (ver index.css). `awake`: olhos abertos (há pendências); sem isso, fechados
 * e sorridentes (tudo em dia).
 */
export function KiwiArt({ awake }: { awake: boolean }) {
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
        <path
          className="kiwi-art__cap-base"
          d="M34 6.5v-2l6-1 6 1v2q-6 3-12 0Z"
        />
        <path className="kiwi-art__cap" d="M30 3l10-3.5 10 3.5-10 4Z" />
        <path className="kiwi-art__tassel" d="M40 3l7 2.5v5" />
        <circle className="kiwi-art__tassel-end" cx="47" cy="11" r="1.3" />
      </g>
    </svg>
  );
}
