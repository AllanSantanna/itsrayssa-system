import type { Tone } from './tone';

const tones: Tone[] = ['primary', 'accent', 'success', 'warning'];

/** Iniciais num círculo; o tom é estável para o mesmo nome. Decorativo. */
export function Avatar({
  name,
  initials,
  large = false,
}: {
  name: string;
  initials: string;
  large?: boolean;
}) {
  let hash = 0;
  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const tone = tones[hash % tones.length]!;
  return (
    <span
      className={`avatar tone-${tone}${large ? ' avatar--large' : ''}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}
