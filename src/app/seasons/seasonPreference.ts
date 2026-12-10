import { useSyncExternalStore } from 'react';
import { todayIso } from '../../shared/dates/civilDate';
import { seasonPeriodOn, type Season } from './seasons';

/**
 * Enfeites de época neste aparelho. Ligados por padrão; a escolha fica no
 * `localStorage` (não é dado de aluno e não entra no backup).
 */
export const SEASONAL_STORAGE_KEY = 'itsrayssa-system:seasonal';
const SEASON_EVENT = 'itsrayssa-system:seasonchange';

/** Vale só nesta página quando o aparelho não deixa gravar (modo restrito). */
let fallback: string | null = null;

export function seasonalEnabled(): boolean {
  if (fallback !== null) return fallback !== 'off';
  try {
    return localStorage.getItem(SEASONAL_STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSeasonalEnabled(enabled: boolean): void {
  const value = enabled ? 'on' : 'off';
  try {
    localStorage.setItem(SEASONAL_STORAGE_KEY, value);
    fallback = null;
  } catch {
    fallback = value;
  }
  window.dispatchEvent(new Event(SEASON_EVENT));
}

export function subscribeSeason(callback: () => void): () => void {
  window.addEventListener(SEASON_EVENT, callback);
  return () => window.removeEventListener(SEASON_EVENT, callback);
}

/** Época cujo enfeite aparece agora; `null` desligado ou fora das épocas. */
export function useSeason(): Season | null {
  const enabled = useSyncExternalStore(subscribeSeason, seasonalEnabled);
  if (!enabled) return null;
  return seasonPeriodOn(todayIso())?.season ?? null;
}
