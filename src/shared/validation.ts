/** Verificações básicas para validar dados lidos do storage ou de backups. */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isString(value: unknown): value is string {
  return typeof value === 'string';
}

export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

export function isIntegerBetween(
  value: unknown,
  min: number,
  max: number,
): value is number {
  return (
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value >= min &&
    value <= max
  );
}

export function isOneOf<Value extends string>(
  value: unknown,
  options: readonly Value[],
): value is Value {
  return typeof value === 'string' && options.includes(value as Value);
}

/** IDs únicos numa lista de registros. */
export function hasUniqueIds(items: readonly { id: string }[]): boolean {
  return new Set(items.map((item) => item.id)).size === items.length;
}

export function newId(): string {
  return globalThis.crypto.randomUUID();
}
