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
];
