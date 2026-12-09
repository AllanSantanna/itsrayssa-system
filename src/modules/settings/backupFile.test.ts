import { describe, expect, it } from 'vitest';
import { createInitialData } from '../../app/appState';
import { makeReport, makeStudent } from '../../test/fixtures';
import {
  BACKUP_KIND,
  backupFileName,
  createBackupFile,
  parseBackupFile,
} from './backupFile';

const now = new Date('2026-12-08T15:00:00.000Z');

describe('arquivo de backup', () => {
  it('ida e volta preserva os dados', () => {
    const data = {
      ...createInitialData(),
      students: [makeStudent()],
      reports: [makeReport()],
      lastBackupAt: '2026-12-01T10:00:00.000Z',
    };
    expect(parseBackupFile(createBackupFile(data, now))).toEqual({
      status: 'valid',
      data,
      exportedAt: '2026-12-08T15:00:00.000Z',
    });
  });

  it('nomeia o arquivo com a data local', () => {
    expect(backupFileName(new Date(2026, 11, 8, 23))).toBe(
      'itsrayssa-backup-2026-12-08.json',
    );
  });

  it.each([
    ['texto que não é JSON', 'não foi possível lê-lo'],
    ['{"kind":"outro"}', 'não é um backup do ItsRayssa'],
    [JSON.stringify({ kind: BACKUP_KIND, version: 1 }), 'incompleto'],
    [
      JSON.stringify({
        kind: BACKUP_KIND,
        version: 99,
        exportedAt: now.toISOString(),
        data: {},
      }),
      'versão mais nova',
    ],
    [
      JSON.stringify({
        kind: BACKUP_KIND,
        version: 1,
        exportedAt: now.toISOString(),
        data: { ...createInitialData(), lastBackupAt: 'ontem' },
      }),
      'danificado',
    ],
  ])('recusa %s', (text, message) => {
    const result = parseBackupFile(text);
    expect(result.status).toBe('invalid');
    if (result.status === 'invalid') expect(result.message).toContain(message);
  });
});
