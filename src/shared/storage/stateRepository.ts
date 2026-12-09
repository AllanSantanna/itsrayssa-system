/**
 * Contrato da persistência local. Detalhes e motivos em
 * docs/architecture/persistence.md.
 */

/** Formato de um tipo de estado: versão atual, migração e validação. */
export interface StateSchema<Data> {
  version: number;
  /**
   * Converte dados gravados por uma versão anterior para a atual.
   * Retorna `undefined` quando a versão não é reconhecida.
   */
  migrate(fromVersion: number, data: unknown): unknown;
  isValid(data: unknown): data is Data;
}

/** Registro gravado no IndexedDB. */
export interface StoredRecord {
  version: number;
  /** Aumenta a cada gravação; detecta alterações feitas por outra aba. */
  revision: number;
  savedAt: string;
  data: unknown;
}

export type LoadResult<Data> =
  /** Nada gravado ainda (primeiro uso). */
  | { status: 'empty' }
  | { status: 'loaded'; data: Data; revision: number }
  /**
   * Há dados, mas eles não podem ser lidos com segurança. Ficam intactos:
   * só uma importação explícita de backup os substitui.
   */
  | {
      status: 'protected';
      reason: 'invalid' | 'newer-version';
      revision: number;
    }
  /** O navegador não permitiu acessar o armazenamento. */
  | { status: 'unavailable' };

export type SaveResult =
  | { status: 'saved'; revision: number }
  /** Outra aba gravou antes; nada foi alterado. */
  | { status: 'conflict' }
  /** O navegador recusou a gravação (ex.: espaço); nada foi alterado. */
  | { status: 'failed' };

export interface StateRepository<Data> {
  load(): Promise<LoadResult<Data>>;
  /** Grava se a revisão atual ainda for `expectedRevision` (0 = vazio). */
  save(data: Data, expectedRevision: number): Promise<SaveResult>;
  /**
   * Substitui todo o estado (importação de backup). Na mesma transação,
   * guarda uma cópia interna do estado anterior, inclusive se protegido.
   */
  replace(data: Data, expectedRevision: number): Promise<SaveResult>;
  countCopies(): Promise<number>;
}

/** Revisão de um registro qualquer; registros sem revisão valem 0. */
export function revisionOf(record: unknown): number {
  if (record === undefined) return 0;
  const revision = (record as Partial<StoredRecord> | null)?.revision;
  return typeof revision === 'number' && Number.isSafeInteger(revision)
    ? revision
    : 0;
}

/** Interpreta o registro gravado segundo o formato atual. */
export function decodeRecord<Data>(
  record: unknown,
  schema: StateSchema<Data>,
): LoadResult<Data> {
  if (record === undefined) return { status: 'empty' };
  const revision = revisionOf(record);
  const candidate = record as Partial<StoredRecord> | null;
  const version = candidate?.version;
  if (typeof version !== 'number' || !Number.isSafeInteger(version))
    return { status: 'protected', reason: 'invalid', revision };
  if (version > schema.version)
    return { status: 'protected', reason: 'newer-version', revision };
  const data =
    version === schema.version
      ? candidate?.data
      : schema.migrate(version, candidate?.data);
  return schema.isValid(data)
    ? { status: 'loaded', data, revision }
    : { status: 'protected', reason: 'invalid', revision };
}
