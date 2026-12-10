import { isIsoMonth } from '../shared/dates/civilDate';
import type { IconName } from '../shared/components/Icon';

export const APP_NAME = 'ItsRayssa System';

/** Abas da ficha do aluno. */
export const STUDENT_TABS = [
  { id: 'resumo', label: 'Resumo' },
  { id: 'aulas', label: 'Aulas' },
  { id: 'licoes', label: 'Lições' },
  { id: 'financeiro', label: 'Financeiro' },
] as const;
export type StudentTab = (typeof STUDENT_TABS)[number]['id'];

/** Todas as telas do sistema; cada uma tem URL própria. */
export type Route =
  | { name: 'home' }
  | { name: 'students' }
  | { name: 'student-new' }
  | { name: 'student'; id: string; tab: StudentTab }
  | { name: 'student-edit'; id: string }
  | { name: 'schools' }
  | { name: 'school-new' }
  | { name: 'school'; id: string }
  | { name: 'school-edit'; id: string }
  /** `studentId` nulo: a professora escolhe o aluno no formulário. */
  | { name: 'report-new'; studentId: string | null }
  | { name: 'report-edit'; studentId: string; reportId: string }
  | { name: 'curriculum' }
  /** `month` nulo: mês atual. */
  | { name: 'billing'; month: string | null }
  | { name: 'settings' };

/** Seções da navegação principal, na ordem em que aparecem. */
export const SECTIONS = [
  { id: 'home', label: 'Início', short: 'Início', icon: 'home', path: '/' },
  {
    id: 'students',
    label: 'Alunos',
    short: 'Alunos',
    icon: 'users',
    path: '/alunos',
  },
  {
    id: 'schools',
    label: 'Escolas',
    short: 'Escolas',
    icon: 'school',
    path: '/escolas',
  },
  {
    id: 'curriculum',
    label: 'Lições',
    short: 'Lições',
    icon: 'book',
    path: '/licoes',
  },
  {
    id: 'billing',
    label: 'Financeiro',
    short: 'Financeiro',
    icon: 'wallet',
    path: '/financeiro',
  },
  {
    id: 'settings',
    label: 'Configurações',
    short: 'Ajustes',
    icon: 'settings',
    path: '/configuracoes',
  },
] as const satisfies readonly {
  id: string;
  label: string;
  short: string;
  icon: IconName;
  path: string;
}[];
export type SectionId = (typeof SECTIONS)[number]['id'];

/** Seção da navegação a que a tela pertence (marca o item atual). */
export function sectionOf(route: Route): SectionId {
  switch (route.name) {
    case 'home':
    case 'curriculum':
    case 'billing':
    case 'settings':
      return route.name;
    case 'schools':
    case 'school-new':
    case 'school':
    case 'school-edit':
      return 'schools';
    default:
      return 'students';
  }
}

const base = import.meta.env.BASE_URL.replace(/\/$/, '');
const segment = (value: string) => encodeURIComponent(value);

/** Caminho da tela, sem a base de publicação. */
export function pathOf(route: Route): string {
  switch (route.name) {
    case 'home':
      return '/';
    case 'students':
      return '/alunos';
    case 'student-new':
      return '/alunos/novo';
    case 'student':
      return route.tab === 'resumo'
        ? `/alunos/${segment(route.id)}`
        : `/alunos/${segment(route.id)}/${route.tab}`;
    case 'student-edit':
      return `/alunos/${segment(route.id)}/editar`;
    case 'report-new':
      return route.studentId === null
        ? '/aulas/nova'
        : `/alunos/${segment(route.studentId)}/aulas/nova`;
    case 'report-edit':
      return `/alunos/${segment(route.studentId)}/aulas/${segment(route.reportId)}`;
    case 'schools':
      return '/escolas';
    case 'school-new':
      return '/escolas/nova';
    case 'school':
      return `/escolas/${segment(route.id)}`;
    case 'school-edit':
      return `/escolas/${segment(route.id)}/editar`;
    case 'curriculum':
      return '/licoes';
    case 'billing':
      return route.month === null
        ? '/financeiro'
        : `/financeiro/${route.month}`;
    case 'settings':
      return '/configuracoes';
  }
}

/** Endereço completo (com a base de publicação), para `href`. */
export function hrefOf(route: Route): string {
  return `${base}${pathOf(route)}` || '/';
}

function decode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

/** Tela de um caminho da URL; `null` quando o caminho não existe. */
export function routeFromPath(pathname: string): Route | null {
  const relative =
    base && pathname.startsWith(base) ? pathname.slice(base.length) : pathname;
  const parts = relative.split('/').filter(Boolean).map(decode);
  if (parts.some((part) => part === null)) return null;
  const [first, second, third, fourth, ...rest] = parts as string[];
  if (rest.length > 0) return null;

  if (first === undefined) return { name: 'home' };
  if (first === 'licoes' && second === undefined) return { name: 'curriculum' };
  if (first === 'configuracoes' && second === undefined)
    return { name: 'settings' };
  if (first === 'aulas' && second === 'nova' && third === undefined)
    return { name: 'report-new', studentId: null };
  if (first === 'financeiro' && third === undefined) {
    if (second === undefined) return { name: 'billing', month: null };
    return isIsoMonth(second) ? { name: 'billing', month: second } : null;
  }
  if (first === 'escolas') {
    if (second === undefined) return { name: 'schools' };
    if (second === 'nova')
      return third === undefined ? { name: 'school-new' } : null;
    if (third === undefined) return { name: 'school', id: second };
    if (third === 'editar' && fourth === undefined)
      return { name: 'school-edit', id: second };
    return null;
  }
  if (first !== 'alunos') return null;
  if (second === undefined) return { name: 'students' };
  if (second === 'novo')
    return third === undefined ? { name: 'student-new' } : null;
  const id = second;
  if (third === undefined) return { name: 'student', id, tab: 'resumo' };
  if (third === 'editar' && fourth === undefined)
    return { name: 'student-edit', id };
  if (third === 'aulas' && fourth === 'nova')
    return { name: 'report-new', studentId: id };
  if (third === 'aulas' && fourth !== undefined)
    return { name: 'report-edit', studentId: id, reportId: fourth };
  const tab = STUDENT_TABS.find((item) => item.id === third);
  if (tab && fourth === undefined) return { name: 'student', id, tab: tab.id };
  return null;
}
