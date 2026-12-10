/**
 * Telefone brasileiro: a professora digita só os números e o campo mostra
 * `(11) 91234-5678` (celular) ou `(11) 3123-4567` (fixo). Com o código do
 * país (mais de 11 dígitos começando por 55), mostra `+55 (11) 91234-5678`.
 */
export function formatPhone(text: string): string {
  let digits = text.replace(/\D/g, '');
  let prefix = '';
  if (digits.length > 11 && digits.startsWith('55')) {
    prefix = '+55 ';
    digits = digits.slice(2);
  }
  digits = digits.slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `${prefix}(${digits}`;
  const ddd = digits.slice(0, 2);
  const rest = digits.slice(2);
  if (rest.length <= 4) return `${prefix}(${ddd}) ${rest}`;
  // 9 dígitos depois do DDD: celular (5 + 4); até 8: fixo (4 + 4).
  const split = rest.length === 9 ? 5 : 4;
  return `${prefix}(${ddd}) ${rest.slice(0, split)}-${rest.slice(split)}`;
}

/** Telefone completo: DDD + 8 ou 9 dígitos (com ou sem o 55 do país). */
export function isCompletePhone(text: string): boolean {
  const digits = text.replace(/\D/g, '');
  const national =
    digits.length > 11 && digits.startsWith('55') ? digits.slice(2) : digits;
  return national.length === 10 || national.length === 11;
}

const digitsOf = (text: string) => text.replace(/\D/g, '');

/**
 * Novo valor do campo depois de uma edição. Se a professora apagou só um
 * separador (`-`, `)` ou espaço), apaga também o dígito antes dele; senão a
 * formatação o colocaria de volta e o campo pareceria travado.
 */
export function editPhone(
  previous: string,
  typed: string,
  cursor: number,
): string {
  const removedSeparator =
    typed.length < previous.length && digitsOf(typed) === digitsOf(previous);
  if (!removedSeparator) return formatPhone(typed);
  const digits = digitsOf(previous);
  const before = digitsOf(typed.slice(0, cursor)).length;
  if (before === 0) return formatPhone(digits);
  return formatPhone(digits.slice(0, before - 1) + digits.slice(before));
}

/** Link do WhatsApp para o telefone (assume Brasil quando sem DDI). */
export function whatsappUrl(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10) return null;
  const full = digits.length <= 11 ? `55${digits}` : digits;
  return `https://wa.me/${full}`;
}
