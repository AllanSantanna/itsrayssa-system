import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { MascotChoice } from '../../app/mascot/MascotChoice';
import { SeasonChoice } from '../../app/seasons/SeasonChoice';
import { releases } from '../../app/whats-new/releases';
import { WhatsNewDialog } from '../../app/whats-new/WhatsNewDialog';
import { Button } from '../../shared/components/Button';
import { ActionButton } from '../../shared/components/ActionButton';
import { Notice } from '../../shared/components/Notice';
import { PageHeader } from '../../shared/components/PageHeader';
import { PaletteChoice } from '../../shared/theme/PaletteChoice';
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
  const [showNews, setShowNews] = useState(false);
  const latest = releases.at(-1);
  return (
    <div className="page-narrow">
      <PageHeader
        title="Configurações"
        description="Backup, proteção dos dados e aparência deste aparelho."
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
        <section className="card" aria-labelledby="appearance-title">
          <h2 id="appearance-title">Aparência</h2>
          <p className="text-muted">
            A escolha vale só neste aparelho. O modo claro ou escuro muda pelo
            botão de sol e lua.
          </p>
          <PaletteChoice />
          <MascotChoice />
          <SeasonChoice />
        </section>
        <section className="card" aria-labelledby="about-title">
          <h2 id="about-title">Sobre o sistema</h2>
          <p>Versão {__APP_VERSION__}</p>
          {latest && (
            <div className="card__actions">
              <Button icon="sparkle" onClick={() => setShowNews(true)}>
                Ver novidades
              </Button>
            </div>
          )}
        </section>
      </div>
      {showNews && latest && (
        <WhatsNewDialog release={latest} onClose={() => setShowNews(false)} />
      )}
    </div>
  );
}
