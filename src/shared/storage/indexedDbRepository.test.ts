import { describe, expect, it } from 'vitest';
import { createIndexedDbRepository, MAX_COPIES } from './indexedDbRepository';
import type { StateSchema } from './stateRepository';

interface Notes {
  notes: string[];
}

/** v1 guardava `{ items }`; a v2 atual usa `{ notes }`. */
const schema: StateSchema<Notes> = {
  version: 2,
  migrate(fromVersion, data) {
    if (fromVersion === 1 && data && typeof data === 'object')
      return { notes: (data as { items?: unknown }).items };
    return undefined;
  },
  isValid(data): data is Notes {
    return (
      typeof data === 'object' &&
      data !== null &&
      Array.isArray((data as Notes).notes) &&
      (data as Notes).notes.every((note) => typeof note === 'string')
    );
  },
};

let counter = 0;
const uniqueName = () => `teste-${++counter}-${Math.random()}`;

/** Grava um registro bruto, como uma versão antiga do app faria. */
function seed(name: string, record: unknown) {
  return new Promise<void>((resolve, reject) => {
    const request = indexedDB.open(name, 1);
    request.onupgradeneeded = () => {
      request.result.createObjectStore('state');
      request.result.createObjectStore('copies', { autoIncrement: true });
    };
    request.onsuccess = () => {
      const transaction = request.result.transaction('state', 'readwrite');
      transaction.objectStore('state').put(record, 'current');
      transaction.oncomplete = () => {
        request.result.close();
        resolve();
      };
      transaction.onerror = () => reject(transaction.error);
    };
  });
}

describe('repositório IndexedDB', () => {
  it('começa vazio e devolve o que gravou', async () => {
    const repository = createIndexedDbRepository(uniqueName(), schema);
    expect(await repository.load()).toEqual({ status: 'empty' });
    expect(await repository.save({ notes: ['a'] }, 0)).toEqual({
      status: 'saved',
      revision: 1,
    });
    expect(await repository.load()).toEqual({
      status: 'loaded',
      data: { notes: ['a'] },
      revision: 1,
    });
  });

  it('recusa gravação com revisão desatualizada (outra aba)', async () => {
    const name = uniqueName();
    const tabA = createIndexedDbRepository(name, schema);
    const tabB = createIndexedDbRepository(name, schema);
    await tabA.save({ notes: ['a'] }, 0);
    expect(await tabB.save({ notes: ['b'] }, 0)).toEqual({
      status: 'conflict',
    });
    expect(await tabB.load()).toMatchObject({ data: { notes: ['a'] } });
  });

  it('recusa dados inválidos sem alterar o que existe', async () => {
    const repository = createIndexedDbRepository(uniqueName(), schema);
    await repository.save({ notes: ['a'] }, 0);
    expect(
      await repository.save({ notes: [1] } as unknown as Notes, 1),
    ).toEqual({ status: 'failed' });
    expect(await repository.load()).toMatchObject({ revision: 1 });
  });

  it('migra dados de uma versão anterior', async () => {
    const name = uniqueName();
    await seed(name, {
      version: 1,
      revision: 4,
      savedAt: '2026-01-01T00:00:00.000Z',
      data: { items: ['antiga'] },
    });
    expect(await createIndexedDbRepository(name, schema).load()).toEqual({
      status: 'loaded',
      data: { notes: ['antiga'] },
      revision: 4,
    });
  });

  it('protege dados ilegíveis ou de versão mais nova', async () => {
    const invalid = uniqueName();
    await seed(invalid, { version: 2, revision: 3, data: { notes: 'x' } });
    expect(await createIndexedDbRepository(invalid, schema).load()).toEqual({
      status: 'protected',
      reason: 'invalid',
      revision: 3,
    });

    const newer = uniqueName();
    await seed(newer, { version: 9, revision: 2, data: {} });
    expect(await createIndexedDbRepository(newer, schema).load()).toEqual({
      status: 'protected',
      reason: 'newer-version',
      revision: 2,
    });
  });

  it('importação guarda cópia do estado anterior, inclusive protegido', async () => {
    const name = uniqueName();
    await seed(name, { version: 9, revision: 2, data: {} });
    const repository = createIndexedDbRepository(name, schema);
    expect(await repository.replace({ notes: ['backup'] }, 2)).toEqual({
      status: 'saved',
      revision: 3,
    });
    expect(await repository.countCopies()).toBe(1);
    expect(await repository.load()).toMatchObject({
      data: { notes: ['backup'] },
    });
  });

  it(`mantém só as ${MAX_COPIES} cópias mais recentes`, async () => {
    const repository = createIndexedDbRepository(uniqueName(), schema);
    let revision =
      (await repository.save({ notes: [] }, 0)).status === 'saved' ? 1 : 0;
    for (let index = 0; index < MAX_COPIES + 3; index++) {
      const result = await repository.replace(
        { notes: [`${index}`] },
        revision,
      );
      if (result.status !== 'saved') throw new Error(result.status);
      revision = result.revision;
    }
    expect(await repository.countCopies()).toBe(MAX_COPIES);
  });
});
