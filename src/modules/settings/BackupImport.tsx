import { useState, type ChangeEvent } from 'react';
import type { AppData } from '../../app/appState';
import { ConfirmDialog } from '../../shared/components/ConfirmDialog';
import { Icon } from '../../shared/components/Icon';
import { Notice } from '../../shared/components/Notice';
import { formatDateTime } from '../../shared/dates/dateTime';
import { parseBackupFile } from './backupFile';

type Pending = { data: AppData; exportedAt: string; fileName: string };
type Message = { tone: 'success' | 'error'; text: string } | null;

/**
 * Restaura um backup por arquivo. O arquivo é validado antes; a
 * substituição só acontece após confirmação explícita, e o estado anterior
 * fica guardado numa cópia interna.
 */
export function BackupImport({
  replaceAll,
}: {
  replaceAll: (data: AppData) => Promise<boolean>;
}) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [message, setMessage] = useState<Message>(null);

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // Permite escolher o mesmo arquivo de novo.
    if (!file) return;
    setMessage(null);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ tone: 'error', text: 'Não foi possível ler o arquivo.' });
      return;
    }
    const parsed = parseBackupFile(text);
    if (parsed.status === 'invalid')
      setMessage({ tone: 'error', text: parsed.message });
    else
      setPending({
        data: parsed.data,
        exportedAt: parsed.exportedAt,
        fileName: file.name,
      });
  }

  async function restore(selected: Pending) {
    const restored = await replaceAll(selected.data);
    setPending(null);
    setMessage(
      restored
        ? {
            tone: 'success',
            text: `Backup de ${formatDateTime(selected.exportedAt)} restaurado. Os dados anteriores foram guardados numa cópia interna.`,
          }
        : {
            tone: 'error',
            text: 'O backup não foi restaurado. Os dados atuais continuam como estavam.',
          },
    );
  }

  return (
    <>
      <div className="card__actions">
        <label className="file-picker">
          <input
            type="file"
            accept="application/json,.json"
            onChange={(event) => void choose(event)}
          />
          <span className="button button--secondary">
            <Icon name="upload" size={18} />
            Restaurar backup
          </span>
        </label>
      </div>
      {message && (
        <Notice tone={message.tone} live>
          {message.text}
        </Notice>
      )}
      {pending && (
        <ConfirmDialog
          title="Restaurar este backup?"
          confirmLabel="Restaurar backup"
          onConfirm={() => restore(pending)}
          onCancel={() => setPending(null)}
        >
          <p>
            Arquivo <strong>{pending.fileName}</strong>, gerado em{' '}
            {formatDateTime(pending.exportedAt)}.
          </p>
          <p>
            Os dados atuais deste aparelho serão substituídos pelos do backup.
            Antes, uma cópia interna dos dados atuais será guardada.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
