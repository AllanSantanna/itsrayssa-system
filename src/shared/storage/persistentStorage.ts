/**
 * Armazenamento persistente: pede ao navegador que não apague os dados
 * deste site para liberar espaço. `unsupported` quando o navegador não
 * oferece a API.
 */
export type PersistenceStatus = 'granted' | 'not-granted' | 'unsupported';

export async function persistenceStatus(): Promise<PersistenceStatus> {
  if (!navigator.storage?.persisted) return 'unsupported';
  try {
    return (await navigator.storage.persisted()) ? 'granted' : 'not-granted';
  } catch {
    return 'unsupported';
  }
}

export async function requestPersistence(): Promise<PersistenceStatus> {
  if (!navigator.storage?.persist) return 'unsupported';
  try {
    return (await navigator.storage.persist()) ? 'granted' : 'not-granted';
  } catch {
    return 'not-granted';
  }
}
