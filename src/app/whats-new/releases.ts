import type { IconName } from '../../shared/components/Icon';

/**
 * Catálogo das Novidades da versão. Faz parte do build: o app não consulta o
 * GitHub nem gera changelog no navegador.
 *
 * Só é alterado na PREPARAÇÃO DE UMA PUBLICAÇÃO, nunca durante o
 * desenvolvimento de uma funcionalidade (docs/product/release-notes.md): uma
 * publicação ganha uma única entrada, acrescentada ao FINAL da lista, com `id`
 * `AAAA-MM-DD` novo e a `version` SemVer igual à do package.json. Entradas já
 * publicadas nunca mudam.
 */
export interface ReleaseItem {
  /** Único em todo o catálogo (impede anunciar a mesma coisa duas vezes). */
  id: string;
  /** Até 32 caracteres. */
  title: string;
  /** De 21 a 140 caracteres, dizendo o que a professora pode fazer agora. */
  description: string;
  icon: IconName;
}
export interface ReleaseGroup {
  title: string;
  items: readonly ReleaseItem[];
}
export interface Release {
  /** `AAAA-MM-DD`; chave que registra as novidades já apresentadas. */
  id: string;
  /** SemVer `MAJOR.MINOR.PATCH` da publicação. */
  version: string;
  groups: readonly ReleaseGroup[];
}

export const RELEASE_ID_PATTERN =
  /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** SemVer 2.0.0 sem pré-lançamento nem metadados. */
export const SEMVER_PATTERN = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** Compara duas versões SemVer (negativo, zero ou positivo). */
export function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  for (let index = 0; index < 3; index++) {
    const diff = (left[index] ?? 0) - (right[index] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

export const releases: readonly Release[] = [
  {
    id: '2026-12-08',
    version: '1.0.0',
    // Primeira publicação: apresenta o sistema inteiro.
    groups: [
      {
        title: 'Alunos',
        items: [
          {
            id: 'students',
            title: 'Cadastro de alunos',
            description:
              'Guarde contato, contrato, dia do pagamento, mensalidade, nota fiscal e aniversário de cada aluno.',
            icon: 'users',
          },
          {
            id: 'contract-import',
            title: 'Importar contrato em PDF',
            description:
              'Envie o contrato em PDF e o cadastro já vem preenchido para você conferir. O cadastro manual continua disponível.',
            icon: 'file',
          },
        ],
      },
      {
        title: 'Aulas',
        items: [
          {
            id: 'lesson-reports',
            title: 'Relatório de aula',
            description:
              'Registre aula normal, reposição ou cancelamento, com o que vimos, desempenho, tarefa de casa e observações.',
            icon: 'edit',
          },
          {
            id: 'lessons-progress',
            title: 'Lições feitas por aluno',
            description:
              'Cadastre o catálogo de lições e veja quais cada aluno já fez e qual é a próxima.',
            icon: 'book',
          },
        ],
      },
      {
        title: 'Financeiro',
        items: [
          {
            id: 'monthly-billing',
            title: 'Mensalidades do mês',
            description:
              'Marque os pagamentos, veja quem está em aberto e quais notas fiscais faltam emitir.',
            icon: 'wallet',
          },
        ],
      },
      {
        title: 'Dia a dia',
        items: [
          {
            id: 'home-overview',
            title: 'Início com o que pede ação',
            description:
              'Mensalidades em aberto, aniversários, contratos para renovar e aulas recentes em um só lugar.',
            icon: 'home',
          },
          {
            id: 'local-backup',
            title: 'Dados no aparelho e backup',
            description:
              'Tudo fica guardado só neste aparelho. Faça backup em arquivo para não perder nada e para trocar de aparelho.',
            icon: 'shield',
          },
          {
            id: 'theme',
            title: 'Tema claro e escuro',
            description:
              'Escolha o tema no botão do topo. Sem escolha, o sistema acompanha o tema do aparelho.',
            icon: 'moon',
          },
        ],
      },
    ],
  },
  {
    id: '2026-12-10',
    version: '1.1.0',
    groups: [
      {
        title: 'Escolas',
        items: [
          {
            id: 'schools-tab',
            title: 'Aba Escolas',
            description:
              'Cadastre as escolas de inglês com contato, CNPJ e valor combinado, e veja o que cada uma pagou ou está atrasado.',
            icon: 'school',
          },
        ],
      },
      {
        title: 'Alunos e lições',
        items: [
          {
            id: 'contracts-flexible',
            title: 'Renovação e aluno sem contrato',
            description:
              'Responda se o aluno vai renovar quando o contrato estiver acabando, e cadastre alunos sem contrato e sem mensalidade.',
            icon: 'users',
          },
          {
            id: 'student-lessons',
            title: 'Lições escolhidas por aluno',
            description:
              'Escolha na ficha quais lições cada aluno faz. Só elas aparecem para ele no relatório de aula.',
            icon: 'book',
          },
        ],
      },
      {
        title: 'Financeiro',
        items: [
          {
            id: 'billing-filters',
            title: 'Filtros e notas no menu',
            description:
              'Busque e filtre as mensalidades do mês. O menu mostra quantas notas fiscais faltam emitir.',
            icon: 'search',
          },
          {
            id: 'billing-calendar',
            title: 'Calendário e férias',
            description:
              'Veja os vencimentos num calendário, marque nele as suas férias e registre o mês de férias de um aluno, sem cobrança.',
            icon: 'calendar',
          },
          {
            id: 'income-chart',
            title: 'Quanto você ganhou',
            description:
              'Gráfico do que entrou de alunos e de escolas em cada um dos últimos 12 meses, também em tabela.',
            icon: 'wallet',
          },
        ],
      },
    ],
  },
  {
    id: '2026-12-11',
    version: '1.2.0',
    groups: [
      {
        title: 'Aparência',
        items: [
          {
            id: 'brand-palette',
            title: 'Logo e cores da Rayssa',
            description:
              'O sistema ganhou o logo de balões do site. Em Configurações, escolha as cores da Rayssa, no tema claro ou escuro.',
            icon: 'sun',
          },
          {
            id: 'kiwi-mascot',
            title: 'Kiwi, o mascote dos avisos',
            description:
              'Quando há algo pendente, o Kiwi mostra um balão com exclamação. Clique nele para ver os avisos. Dá para escondê-lo.',
            icon: 'message',
          },
          {
            id: 'seasonal-decorations',
            title: 'Enfeites de época',
            description:
              'Natal, Carnaval, Páscoa e São João enfeitam o sistema na época certa. Dá para desligar em Configurações.',
            icon: 'sparkle',
          },
        ],
      },
      {
        title: 'Alunos e lições',
        items: [
          {
            id: 'no-contract-fee',
            title: 'Mensalidade sem contrato',
            description:
              'Para aluno sem contrato, marque Gera mensalidade e escolha início, valor e vencimento. A cobrança segue todo mês.',
            icon: 'wallet',
          },
          {
            id: 'lessons-in-student',
            title: 'Lições na ficha do aluno',
            description:
              'Crie e edite as lições na aba Lições de cada aluno. A seção Lições saiu do menu e o progresso foi mantido.',
            icon: 'book',
          },
        ],
      },
    ],
  },
  {
    id: '2026-12-28',
    version: '1.3.0',
    groups: [
      {
        title: 'Financeiro',
        items: [
          {
            id: 'hide-amounts',
            title: 'Esconder os valores',
            description:
              'Toque no olho, no Início ou no Financeiro, para esconder os valores em dinheiro. Toque de novo para mostrar.',
            icon: 'eyeOff',
          },
        ],
      },
    ],
  },
  {
    id: '2026-12-30',
    version: '1.4.0',
    groups: [
      {
        title: 'Financeiro',
        items: [
          {
            id: 'advance-payments',
            title: 'Pagamento antecipado',
            description:
              'O aluno pagou meses à frente? Na aba Financeiro da ficha dele, informe quantos meses e o valor total.',
            icon: 'calendar',
          },
        ],
      },
    ],
  },
];
