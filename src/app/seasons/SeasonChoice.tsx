import { useSyncExternalStore } from 'react';
import { Checkbox } from '../../shared/components/Checkbox';
import { ChoiceGroup } from '../../shared/components/ChoiceGroup';
import { formatDate, todayIso } from '../../shared/dates/civilDate';
import {
  SEASON_PREVIEWS,
  seasonPreview,
  seasonalEnabled,
  setSeasonPreview,
  setSeasonalEnabled,
  subscribeSeason,
} from './seasonPreference';
import { nextSeasonPeriod, seasonLabel, seasonPeriodOn } from './seasons';

/** Liga ou desliga os enfeites de época e permite testar cada um agora. */
export function SeasonChoice() {
  const enabled = useSyncExternalStore(subscribeSeason, seasonalEnabled);
  const preview = useSyncExternalStore(subscribeSeason, seasonPreview);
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
        <>
          <p className="text-muted">
            {current
              ? `Agora: ${seasonLabel(current.season)}, até ${formatDate(current.end)}.`
              : `Próximo enfeite: ${seasonLabel(next.season)}, de ${formatDate(next.start)} a ${formatDate(next.end)}.`}
          </p>
          <ChoiceGroup
            legend="Testar enfeite"
            name="season-preview"
            options={SEASON_PREVIEWS}
            value={preview}
            onChange={setSeasonPreview}
          />
          <p className="text-muted">
            O teste vale até fechar o navegador. Depois, os enfeites voltam a
            seguir a data.
          </p>
        </>
      )}
    </>
  );
}
