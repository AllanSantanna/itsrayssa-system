import { useCallback, useEffect, useRef, useState } from 'react';
import type { StateRepository } from '../shared/storage/stateRepository';
import { createInitialData, type AppData } from './appState';

export type Hydration =
  | { status: 'loading' }
  | { status: 'ready'; data: AppData }
  | { status: 'protected'; reason: 'invalid' | 'newer-version' }
  | { status: 'unavailable' };

/** Executa as gravações em ordem, uma de cada vez. */
function enqueue<Result>(
  queue: { current: Promise<unknown> },
  task: () => Promise<Result>,
): Promise<Result> {
  const next = queue.current.then(task, task);
  queue.current = next.catch(() => undefined);
  return next;
}

/** Aplica uma alteração pura e grava; `null` se a gravação falhou. */
export type Commit = (
  change: (data: AppData) => AppData,
) => Promise<AppData | null>;

/** Falha da última gravação; os dados confirmados continuam na tela. */
export type SaveProblem = 'conflict' | 'failed' | null;

/**
 * Carrega e grava o estado canônico. A tela só muda depois que o IndexedDB
 * confirma a gravação: nada é anunciado como salvo antes disso. Gravações
 * são enfileiradas e cada uma parte do último estado confirmado.
 */
export function useAppState(repository: StateRepository<AppData>) {
  const [hydration, setHydration] = useState<Hydration>({ status: 'loading' });
  const [saveProblem, setSaveProblem] = useState<SaveProblem>(null);
  const confirmed = useRef<{ data: AppData; revision: number } | null>(null);
  const protectedRevision = useRef(0);
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    let active = true;
    void repository.load().then((result) => {
      if (!active) return;
      if (result.status === 'empty' || result.status === 'loaded') {
        const data =
          result.status === 'loaded' ? result.data : createInitialData();
        const revision = result.status === 'loaded' ? result.revision : 0;
        confirmed.current = { data, revision };
        setHydration({ status: 'ready', data });
      } else if (result.status === 'protected') {
        protectedRevision.current = result.revision;
        setHydration({ status: 'protected', reason: result.reason });
      } else setHydration({ status: 'unavailable' });
    });
    return () => {
      active = false;
    };
  }, [repository]);

  /**
   * Aplica uma alteração e grava. Retorna os dados gravados ou `null` se a
   * gravação falhou (os dados anteriores continuam intactos).
   */
  const commit = useCallback(
    (change: (data: AppData) => AppData): Promise<AppData | null> =>
      enqueue(queue, async () => {
        const base = confirmed.current;
        if (!base) return null;
        const next = change(base.data);
        const result = await repository.save(next, base.revision);
        if (result.status !== 'saved') {
          setSaveProblem(result.status);
          return null;
        }
        confirmed.current = { data: next, revision: result.revision };
        setSaveProblem(null);
        setHydration({ status: 'ready', data: next });
        return next;
      }),
    [repository],
  );

  /**
   * Substitui todos os dados (importação de backup). Funciona também com
   * dados protegidos: o repositório guarda uma cópia do estado anterior.
   */
  const replaceAll = useCallback(
    (data: AppData): Promise<boolean> =>
      enqueue(queue, async () => {
        const revision =
          confirmed.current?.revision ?? protectedRevision.current;
        const result = await repository.replace(data, revision);
        if (result.status !== 'saved') {
          setSaveProblem(result.status);
          return false;
        }
        confirmed.current = { data, revision: result.revision };
        setSaveProblem(null);
        setHydration({ status: 'ready', data });
        return true;
      }),
    [repository],
  );

  return { hydration, saveProblem, commit, replaceAll };
}
