import { isIsoDate } from '../dates/civilDate';
import { decimalToCents } from '../money/money';

/** Erro de um campo específico: o `Form` o associa ao campo pelo `name`. */
export class FieldError extends Error {
  readonly field: string;
  constructor(field: string, message: string) {
    super(message);
    this.name = 'FieldError';
    this.field = field;
  }
}

export function readText(data: FormData, name: string): string {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim() : '';
}

export function readRequiredText(
  data: FormData,
  name: string,
  label: string,
): string {
  const value = readText(data, name);
  if (!value) throw new FieldError(name, `Preencha ${label}.`);
  return value;
}

export function readDate(data: FormData, name: string, label: string): string {
  const value = readText(data, name);
  if (!isIsoDate(value)) throw new FieldError(name, `Informe ${label}.`);
  return value;
}

export function readCents(data: FormData, name: string, label: string): number {
  const cents = decimalToCents(readText(data, name));
  if (cents === null) throw new FieldError(name, `Informe ${label}.`);
  return cents;
}

export function readInteger(
  data: FormData,
  name: string,
  label: string,
  { min, max }: { min: number; max: number },
): number {
  const text = readText(data, name);
  const value = Number(text);
  if (!/^\d+$/.test(text) || value < min || value > max)
    throw new FieldError(
      name,
      `Informe ${label} entre ${min} e ${max.toLocaleString('pt-BR')}.`,
    );
  return value;
}

/** Link opcional: vazio ou um endereço `http(s)` completo. */
export function readOptionalUrl(data: FormData, name: string): string {
  const value = readText(data, name);
  if (!value) return '';
  const url = URL.canParse(value) ? new URL(value) : null;
  if (url && (url.protocol === 'http:' || url.protocol === 'https:'))
    return url.href;
  throw new FieldError(
    name,
    'Informe um link completo, começando com https://.',
  );
}
