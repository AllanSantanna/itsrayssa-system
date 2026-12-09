import type { AppData } from '../../app/appState';
import { ActionButton } from '../../shared/components/ActionButton';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { BackupImport } from './BackupImport';
import { formatDateTime } from '../../shared/dates/dateTime';
import { StorageProtection } from './StorageProtection';
import { useBackupExport } from './useBackupExport';

export function SettingsPage({
  data,
  commit,
  replaceAll,
}: {
  data: AppData;
  commit: (change: (data: AppData) => AppData) => Promise<AppData | null>;
  replaceAll: (data: AppData) => Promise<boolean>;
}) {
  const backup = useBackupExport(commit);
  return (
    <>
      <PageHeader
        title="Configurações"
        description="Backup e proteção dos dados guardados neste aparelho."
      />
      <div className="stack">
        <section className="card" aria-labelledby="backup-title">
          <h2 id="backup-title">Backup dos dados</h2>
          <p className="text-muted">
            Os dados ficam só neste aparelho. O backup é um arquivo com todos
            eles: use-o para não perder nada e para levar os dados a outro
            aparelho.
          </p>
          <p>
            {data.lastBackupAt
              ? `Último backup: ${formatDateTime(data.lastBackupAt)}.`
              : 'Nenhum backup feito ainda.'}
          </p>
          <div className="card__actions">
            <ActionButton
              icon="download"
              disabled={backup.busy}
              onClick={() => void backup.exportBackup()}
            >
              Fazer backup
            </ActionButton>
          </div>
          {backup.message && (
            <Notice tone={backup.message.tone} live>
              {backup.message.text}
            </Notice>
          )}
          <BackupImport replaceAll={replaceAll} />
        </section>
        <section className="card" aria-labelledby="protection-title">
          <h2 id="protection-title">Proteção do armazenamento</h2>
          <StorageProtection />
        </section>
      </div>
    </>
  );
}
