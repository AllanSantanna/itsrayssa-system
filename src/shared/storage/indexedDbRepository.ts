import {
  decodeRecord,
  revisionOf,
  type SaveResult,
  type StateRepository,
  type StateSchema,
  type StoredRecord,
} from './stateRepository';

const DATABASE_VERSION = 1;
const STATE_STORE = 'state';
const COPIES_STORE = 'copies';
const CURRENT_KEY = 'current';
/** Cópias internas guardadas antes de cada importação (as mais recentes). */
export const MAX_COPIES = 10;

function openDatabase(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível.'));
      return;
    }
    const request = indexedDB.open(name, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STATE_STORE))
        database.createObjectStore(STATE_STORE);
      if (!database.objectStoreNames.contains(COPIES_STORE))
        database.createObjectStore(COPIES_STORE, { autoIncrement: true });
    };
    request.onsuccess = () => {
      const database = request.result;
      // Outra aba com versão nova do banco: libera para a atualização.
      database.onversionchange = () => database.close();
      resolve(database);
    };
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Banco bloqueado.'));
  });
}

/**
 * Repositório transacional no IndexedDB do navegador. Leitura da revisão,
 * comparação e gravação acontecem na mesma transação: duas abas nunca
 * sobrescrevem uma à outra em silêncio.
 */
export function createIndexedDbRepository<Data>(
  databaseName: string,
  schema: StateSchema<Data>,
): StateRepository<Data> {
  let connection: Promise<IDBDatabase> | null = null;
  function database() {
    connection ??= openDatabase(databaseName).catch((error: unknown) => {
      connection = null;
      throw error;
    });
    return connection;
  }

  async function write(
    data: Data,
    expectedRevision: number,
    keepCopy: boolean,
  ): Promise<SaveResult> {
    if (!schema.isValid(data)) return { status: 'failed' };
    let db: IDBDatabase;
    try {
      db = await database();
    } catch {
      return { status: 'failed' };
    }
    return new Promise<SaveResult>((resolve) => {
      let result: SaveResult = { status: 'failed' };
      let transaction: IDBTransaction;
      try {
        transaction = db.transaction([STATE_STORE, COPIES_STORE], 'readwrite');
      } catch {
        resolve({ status: 'failed' });
        return;
      }
      const state = transaction.objectStore(STATE_STORE);
      const copies = transaction.objectStore(COPIES_STORE);
      const current = state.get(CURRENT_KEY);
      current.onsuccess = () => {
        const stored: unknown = current.result;
        const revision = revisionOf(stored);
        if (revision !== expectedRevision) {
          result = { status: 'conflict' };
          return; // Nada é gravado; a transação termina sem alterações.
        }
        if (keepCopy && stored !== undefined) {
          copies.add({ copiedAt: new Date().toISOString(), record: stored });
          const keys = copies.getAllKeys();
          keys.onsuccess = () => {
            const excess = keys.result.length - MAX_COPIES;
            for (const key of keys.result.slice(0, Math.max(0, excess)))
              copies.delete(key);
          };
        }
        const next: StoredRecord = {
          version: schema.version,
          revision: revision + 1,
          savedAt: new Date().toISOString(),
          data,
        };
        state.put(next, CURRENT_KEY);
        result = { status: 'saved', revision: next.revision };
      };
      transaction.oncomplete = () => resolve(result);
      transaction.onerror = () => resolve({ status: 'failed' });
      transaction.onabort = () => resolve({ status: 'failed' });
    });
  }

  return {
    async load() {
      let db: IDBDatabase;
      try {
        db = await database();
      } catch {
        return { status: 'unavailable' };
      }
      return new Promise((resolve) => {
        try {
          const request = db
            .transaction(STATE_STORE, 'readonly')
            .objectStore(STATE_STORE)
            .get(CURRENT_KEY);
          request.onsuccess = () =>
            resolve(decodeRecord(request.result, schema));
          request.onerror = () => resolve({ status: 'unavailable' });
        } catch {
          resolve({ status: 'unavailable' });
        }
      });
    },
    save: (data, expectedRevision) => write(data, expectedRevision, false),
    replace: (data, expectedRevision) => write(data, expectedRevision, true),
    async countCopies() {
      const db = await database();
      return new Promise((resolve, reject) => {
        const request = db
          .transaction(COPIES_STORE, 'readonly')
          .objectStore(COPIES_STORE)
          .count();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
    },
  };
}
