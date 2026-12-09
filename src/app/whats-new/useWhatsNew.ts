import { useEffect, useState } from 'react';
import { decideWhatsNew } from './presentation';
import { releases, type Release } from './releases';
import { readSeenRelease, writeSeenRelease } from './whatsNewPreference';

/**
 * Abre as novidades uma única vez por versão, só quando os dados já foram
 * carregados e a professora está no Início (nunca interrompe um formulário).
 * A versão vista só é gravada ao fechar.
 */
export function useWhatsNew({
  ready,
  hasData,
  onHome,
  catalog = releases,
}: {
  ready: boolean;
  hasData: boolean;
  onHome: boolean;
  catalog?: readonly Release[];
}) {
  const [release, setRelease] = useState<Release | null>(null);

  useEffect(() => {
    if (!ready || !onHome) return;
    const decision = decideWhatsNew(catalog, readSeenRelease(), hasData);
    if (decision.action === 'register') writeSeenRelease(decision.id);
    // Decisão tomada a partir do localStorage, um sistema externo ao React.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (decision.action === 'show') setRelease(decision.release);
  }, [ready, onHome, hasData, catalog]);

  return {
    release,
    close() {
      if (release) writeSeenRelease(release.id);
      setRelease(null);
    },
  };
}
