import { useSyncExternalStore } from 'react';
import { Checkbox } from '../../shared/components/Checkbox';
import { formatDate, todayIso } from '../../shared/dates/civilDate';
import {
  seasonalEnabled,
  setSeasonalEnabled,
  subscribeSeason,
} from './seasonPreference';
import { nextSeasonPeriod, seasonLabel, seasonPeriodOn } from './seasons';

/** Liga ou desliga os enfeites de época. */
export function SeasonChoice() {
  const enabled = useSyncExternalStore(subscribeSeason, seasonalEnabled);
  const today = todayIso();
  const current = seasonPeriodOn(today);
  const next = nextSeasonPeriod(today);
  return (
    <>
      <Checkbox
        label="Enfeites de época"
        description="Natal, Carnaval e São João enfeitam o mês todo; a Páscoa, a Semana Santa."
        checked={enabled}
        onChange={setSeasonalEnabled}
      />
      {enabled && (
        <p className="text-muted">
          {current
            ? `Agora: ${seasonLabel(current.season)}, até ${formatDate(current.end)}.`
            : `Próximo enfeite: ${seasonLabel(next.season)}, de ${formatDate(next.start)} a ${formatDate(next.end)}.`}
        </p>
      )}
    </>
  );
}
