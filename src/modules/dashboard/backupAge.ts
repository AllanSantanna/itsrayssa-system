import { daysBetween, todayIso } from '../../shared/dates/civilDate';

/** A partir de quantos dias sem backup o Início pede um novo. */
export const BACKUP_REMINDER_DAYS = 7;

/** Dias de calendário desde o último backup; `null` se nunca houve. */
export function backupAge(
  lastBackupAt: string | null,
  now = new Date(),
): number | null {
  if (lastBackupAt === null) return null;
  return daysBetween(todayIso(now), todayIso(new Date(lastBackupAt)));
}
