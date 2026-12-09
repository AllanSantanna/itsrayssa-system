import { addDays, addMonths, isIsoDate } from '../../../shared/dates/civilDate';
import { decimalToCents } from '../../../shared/money/money';
import { MAX_CONTRACT_MONTHS, type Student } from '../model';

/** Dados do cadastro que podem vir do contrato. Nada além disso é lido. */
export type ContractDraft = Partial<
  Pick<
    Student,
    | 'name'
    | 'email'
    | 'phone'
    | 'birthday'
    | 'contractStart'
    | 'contractMonths'
    | 'paymentDay'
    | 'monthlyFeeCents'
  >
>;

export const CONTRACT_FIELDS = [
  { key: 'name', label: 'nome' },
  { key: 'email', label: 'e-mail' },
  { key: 'phone', label: 'telefone' },
  { key: 'birthday', label: 'aniversário' },
  { key: 'contractStart', label: 'início do contrato' },
  { key: 'contractMonths', label: 'duração' },
  { key: 'paymentDay', label: 'dia do pagamento' },
  { key: 'monthlyFeeCents', label: 'mensalidade' },
] as const satisfies readonly { key: keyof ContractDraft; label: string }[];

const MONTHS = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
];
const DATE = String.raw`(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})`;
const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const PHONE = /(?:\+?55\s*)?\(?\d{2}\)?\s*9?\s?\d{4}[-\s.]?\d{4}\b/g;
const MONEY = /R\$\s*(\d{1,3}(?:\.\d{3})+,\d{2}|\d+(?:,\d{2})?)/gi;
const PARTICLES = new Set(['da', 'das', 'de', 'do', 'dos', 'e']);

/** Datas por extenso (`1º de julho de 2026`) viram `01/07/2026`. */
function normalize(text: string): string {
  return text
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(
      new RegExp(
        String.raw`(\d{1,2})\s*[ºo°]?\s+de\s+(${MONTHS.join('|')})\s+de\s+(\d{4})`,
        'gi',
      ),
      (_match, day: string, month: string, year: string) =>
        `${day}/${MONTHS.indexOf(month.toLowerCase()) + 1}/${year}`,
    );
}

function isoFrom(day: string, month: string, year: string): string | null {
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return isIsoDate(iso) ? iso : null;
}

/** Primeira data logo depois de um dos rótulos. */
function dateAfter(text: string, labels: string): string | null {
  const match = new RegExp(String.raw`(?:${labels})\s*:?\s*${DATE}`, 'i').exec(
    text,
  );
  return match ? isoFrom(match[1]!, match[2]!, match[3]!) : null;
}

/**
 * Trecho do contrato que descreve o aluno: do rótulo `CONTRATANTE:` (ou
 * `ALUNO:`) até a qualificação da outra parte ou da primeira cláusula.
 * `null` quando o contrato não tem esses rótulos.
 */
function studentBlock(text: string): string | null {
  const start = /\b(?:CONTRATANTE|ALUN[OA](?:\s*\(A\))?)\s*[:\-\u2013]/i.exec(
    text,
  );
  if (!start) return null;
  const rest = text.slice(start.index);
  const end = /\bCONTRATAD[AO]\s*[:\-\u2013]|CL[ÁA]USULA/i.exec(
    rest.slice(start[0].length),
  );
  return rest.slice(
    0,
    end ? start[0].length + end.index : Math.min(rest.length, 700),
  );
}

/** Um valor só: o do trecho do aluno ou, sem rótulos, o único do texto. */
function single(
  block: string | null,
  text: string,
  pattern: RegExp,
): string | null {
  const inBlock = block?.match(pattern);
  if (inBlock?.[0]) return inBlock[0];
  const all = [...new Set(text.match(pattern) ?? [])];
  return all.length === 1 ? all[0]! : null;
}

function titleCase(name: string): string {
  if (name !== name.toUpperCase()) return name;
  return name
    .toLowerCase()
    .split(' ')
    .map((word, index) =>
      index > 0 && PARTICLES.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');
}

function findName(block: string | null): string | null {
  if (!block) return null;
  const match =
    /nome(?:\s+completo)?\s*:\s*([^\n,;]+)/i.exec(block) ??
    /^(?:CONTRATANTE|ALUN[OA](?:\s*\(A\))?)\s*[:\-\u2013]\s*([^\n,;]+)/i.exec(
      block,
    );
  const name = match?.[1]
    ?.replace(/\.(?:\s.*)?$/, '')
    .replace(
      /\s+(?:portador|brasileir|inscrit|nascid|residente|CPF|RG|e-?mail|telefone).*$/i,
      '',
    )
    .trim();
  if (!name || name.length < 3 || name.length > 80 || !/\p{L}/u.test(name))
    return null;
  return titleCase(name);
}

function findPhone(block: string | null, text: string): string | null {
  const labeled = new RegExp(
    String.raw`(?:telefone|celular|whats\s*app|fone|tel\.)\s*:?\s*(${PHONE.source})`,
    'i',
  );
  const phone =
    (block && labeled.exec(block)?.[1]) ??
    labeled.exec(text)?.[1] ??
    single(block, text, PHONE);
  const digits = phone?.replace(/\D/g, '') ?? '';
  return phone && digits.length >= 10 && digits.length <= 13
    ? phone.trim()
    : null;
}

/** Mensalidade: o valor em reais mais perto de "mensal"; ou o único valor. */
function findFee(text: string): number | null {
  const values = [...text.matchAll(MONEY)];
  const near = values.find((match) =>
    /mensal|por m[eê]s|mensalidade/i.test(
      text.slice(Math.max(0, match.index - 120), match.index + 80),
    ),
  );
  const distinct = [...new Set(values.map((match) => match[1]))];
  const chosen = near?.[1] ?? (distinct.length === 1 ? distinct[0] : null);
  return chosen
    ? decimalToCents(chosen.replace(/\./g, '').replace(',', '.'))
    : null;
}

function findPaymentDay(text: string): number | null {
  const patterns = [
    /todo\s+(?:o\s+)?dia\s+(\d{1,2})\b/i,
    /at[ée]\s+o\s+dia\s+(\d{1,2})\b/i,
    /dia\s+(\d{1,2})\s*(?:\([^)]*\)\s*)?(?:de\s+cada|de\s+todo|do\s+m[eê]s)/i,
    /vencimento[^.]{0,60}?dia\s+(\d{1,2})\b/i,
  ];
  for (const pattern of patterns) {
    const day = Number(pattern.exec(text)?.[1]);
    if (day >= 1 && day <= 31) return day;
  }
  return null;
}

function findMonths(text: string): number | null {
  const all = [...text.matchAll(/(\d{1,2})\s*(?:\([^)]*\)\s*)?meses\b/gi)];
  const near = all.find((match) =>
    /prazo|vig[eê]ncia|dura[çc][ãa]o|per[ií]odo/i.test(
      text.slice(Math.max(0, match.index - 120), match.index),
    ),
  );
  const distinct = [...new Set(all.map((match) => match[1]))];
  const months = Number(
    near?.[1] ?? (distinct.length === 1 ? distinct[0] : NaN),
  );
  return months >= 1 && months <= MAX_CONTRACT_MONTHS ? months : null;
}

/** Vigência "de DD/MM/AAAA a DD/MM/AAAA": início e, se fechar, meses. */
function findPeriod(
  text: string,
): { start: string; months: number | null } | null {
  const match = new RegExp(
    String.raw`${DATE}\s*(?:a|até|ao?)\s*${DATE}`,
    'i',
  ).exec(text);
  if (!match) return null;
  const start = isoFrom(match[1]!, match[2]!, match[3]!);
  const end = isoFrom(match[4]!, match[5]!, match[6]!);
  if (!start || !end || end <= start) return null;
  for (let months = 1; months <= MAX_CONTRACT_MONTHS; months++) {
    const last = addDays(addMonths(start, months), -1);
    if (last === end) return { start, months };
    if (last > end) break;
  }
  return { start, months: null };
}

/**
 * Lê o texto de um contrato e devolve só os campos reconhecidos com
 * segurança. O que for ambíguo fica de fora para a professora preencher.
 * Documentos de identidade e endereço nunca são lidos.
 */
export function parseContract(raw: string): ContractDraft {
  const text = normalize(raw);
  const block = studentBlock(text);
  const draft: ContractDraft = {};

  const name = findName(block);
  if (name) draft.name = name;
  const email = single(block, text, EMAIL);
  if (email) draft.email = email.toLowerCase();
  const phone = findPhone(block, text);
  if (phone) draft.phone = phone;
  const birthday = dateAfter(
    block ?? text,
    String.raw`nascid[oa]\s+em|data\s+de\s+nascimento|nascimento`,
  );
  if (birthday) draft.birthday = birthday;

  const period = findPeriod(text);
  const start =
    dateAfter(
      text,
      String.raw`a\s+partir\s+de|in[ií]cio\s+(?:em|no\s+dia|das\s+aulas\s+em)?|com\s+in[ií]cio\s+em`,
    ) ?? period?.start;
  if (start) draft.contractStart = start;
  const months = findMonths(text) ?? period?.months ?? null;
  if (months) draft.contractMonths = months;
  const day = findPaymentDay(text);
  if (day) draft.paymentDay = day;
  const fee = findFee(text);
  if (fee !== null) draft.monthlyFeeCents = fee;
  return draft;
}
