import {
  APP_STATE_VERSION,
  appStateSchema,
  type AppData,
} from '../../app/appState';
import { isIsoDateTime, todayIso } from '../../shared/dates/civilDate';

/** Identifica arquivos deste sistema; outros JSON são recusados. */
export const BACKUP_KIND = 'itsrayssa-system/backup';

interface BackupFile {
  kind: typeof BACKUP_KIND;
  version: number;
  exportedAt: string;
  data: unknown;
}

export type ParsedBackup =
  | { status: 'valid'; data: AppData; exportedAt: string }
  | { status: 'invalid'; message: string };

export function createBackupFile(data: AppData, now = new Date()): string {
  const file: BackupFile = {
    kind: BACKUP_KIND,
    version: APP_STATE_VERSION,
    exportedAt: now.toISOString(),
    data,
  };
  return JSON.stringify(file, null, 2);
}

export function backupFileName(now = new Date()): string {
  return `itsrayssa-backup-${todayIso(now)}.json`;
}

/** Valida um arquivo de backup sem alterar nada. */
export function parseBackupFile(text: string): ParsedBackup {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return {
      status: 'invalid',
      message: 'O arquivo não é um backup válido (não foi possível lê-lo).',
    };
  }
  const file = parsed as Partial<BackupFile> | null;
  if (typeof file !== 'object' || file === null || file.kind !== BACKUP_KIND)
    return {
      status: 'invalid',
      message: 'Este arquivo não é um backup do ItsRayssa System.',
    };
  if (
    typeof file.version !== 'number' ||
    !Number.isSafeInteger(file.version) ||
    !isIsoDateTime(file.exportedAt)
  )
    return { status: 'invalid', message: 'O backup está incompleto.' };
  if (file.version > APP_STATE_VERSION)
    return {
      status: 'invalid',
      message:
        'Este backup foi feito numa versão mais nova do sistema. Atualize a página e tente de novo.',
    };
  const data =
    file.version === APP_STATE_VERSION
      ? file.data
      : appStateSchema.migrate(file.version, file.data);
  if (!appStateSchema.isValid(data))
    return {
      status: 'invalid',
      message: 'O conteúdo do backup está danificado e não pode ser usado.',
    };
  return { status: 'valid', data, exportedAt: file.exportedAt };
}

/** Baixa o texto como arquivo no aparelho. */
export function downloadText(text: string, fileName: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: 'application/json' }),
  );
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // Alguns navegadores leem o arquivo depois do clique.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
