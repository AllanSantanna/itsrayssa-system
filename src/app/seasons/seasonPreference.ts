import { useSyncExternalStore } from 'react';
import { todayIso } from '../../shared/dates/civilDate';
import { SEASONS, seasonPeriodOn, type Season } from './seasons';

/**
 * Enfeites de época neste aparelho. Ligados por padrão; a escolha fica no
 * `localStorage` (não é dado de aluno e não entra no backup). O teste de um
 * enfeite fica só na sessão (`sessionStorage`): ao fechar o navegador, os
 * enfeites voltam a seguir a data.
 */
export const SEASONAL_STORAGE_KEY = 'itsrayssa-system:seasonal';
export const SEASON_PREVIEW_STORAGE_KEY = 'itsrayssa-system:season-preview';
const SEASON_EVENT = 'itsrayssa-system:seasonchange';

/**
 * `date`: segue o calendário; `none`: mostra o sistema sem enfeite; as outras
 * opções mostram um enfeite agora.
 */
export const SEASON_PREVIEWS = [
  { value: 'date', label: 'Pela data' },
  { value: 'none', label: 'Normal (sem enfeite)' },
  ...SEASONS,
] as const;
export type SeasonPreview = (typeof SEASON_PREVIEWS)[number]['value'];

/** Valem só nesta página quando o aparelho não deixa gravar (modo restrito). */
const fallback = new Map<string, string>();

function read(storage: () => Storage, key: string): string | null {
  const value = fallback.get(key);
  if (value !== undefined) return value;
  try {
    return storage().getItem(key);
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: string): void {
  try {
    storage().setItem(key, value);
    fallback.delete(key);
  } catch {
    fallback.set(key, value);
  }
  window.dispatchEvent(new Event(SEASON_EVENT));
}

export function seasonalEnabled(): boolean {
  return read(() => localStorage, SEASONAL_STORAGE_KEY) !== 'off';
}

export function setSeasonalEnabled(enabled: boolean): void {
  write(() => localStorage, SEASONAL_STORAGE_KEY, enabled ? 'on' : 'off');
}

export function seasonPreview(): SeasonPreview {
  const value = read(() => sessionStorage, SEASON_PREVIEW_STORAGE_KEY);
  return SEASON_PREVIEWS.find((item) => item.value === value)?.value ?? 'date';
}

export function setSeasonPreview(preview: SeasonPreview): void {
  write(() => sessionStorage, SEASON_PREVIEW_STORAGE_KEY, preview);
}

export function subscribeSeason(callback: () => void): () => void {
  window.addEventListener(SEASON_EVENT, callback);
  return () => window.removeEventListener(SEASON_EVENT, callback);
}

/** Época cujo enfeite aparece agora; `null` desligado ou fora das épocas. */
export function useSeason(): Season | null {
  const enabled = useSyncExternalStore(subscribeSeason, seasonalEnabled);
  const preview = useSyncExternalStore(subscribeSeason, seasonPreview);
  if (!enabled || preview === 'none') return null;
  if (preview !== 'date') return preview;
  return seasonPeriodOn(todayIso())?.season ?? null;
}
