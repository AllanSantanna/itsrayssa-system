import { useState } from 'react';
import type { AppData } from '../../app/appState';
import { backupFileName, createBackupFile, downloadText } from './backupFile';

export type BackupMessage = { tone: 'success' | 'error'; text: string } | null;

/**
 * Exporta o backup: primeiro registra a data do backup (gravação
 * confirmada), depois baixa o arquivo com exatamente os dados gravados.
 */
export function useBackupExport(
  commit: (change: (data: AppData) => AppData) => Promise<AppData | null>,
) {
  const [message, setMessage] = useState<BackupMessage>(null);
  const [busy, setBusy] = useState(false);

  async function exportBackup() {
    setBusy(true);
    setMessage(null);
    const now = new Date();
    try {
      const saved = await commit((data) => ({
        ...data,
        lastBackupAt: now.toISOString(),
      }));
      if (!saved) {
        setMessage({
          tone: 'error',
          text: 'Não foi possível registrar o backup. Nenhum arquivo foi gerado; tente de novo.',
        });
        return;
      }
      const fileName = backupFileName(now);
      downloadText(createBackupFile(saved, now), fileName);
      setMessage({
        tone: 'success',
        text: `Backup gerado: ${fileName}. Guarde o arquivo num local privado, porque ele contém dados pessoais dos alunos.`,
      });
    } finally {
      setBusy(false);
    }
  }

  return { exportBackup, message, busy };
}
