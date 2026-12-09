# Regras de desenvolvimento

Ponto de entrada: [AGENTS.md](../../AGENTS.md). Índices:
[design system](../design-system/README.md) e [arquitetura](../architecture/README.md).
O fluxo de Git obrigatório está no [guia de Git](git-workflow.md).

## Antes e durante a implementação

1. Leia as regras e a documentação do assunto. Inspecione o código vigente e o
   estado do Git; não reverta trabalho existente.
2. Localize componente e fluxo equivalentes. Defina o menor escopo necessário.
3. Reutilize componentes, tokens e leitores de formulário. Grave dados só por
   `useAppState`. Preserve os limites entre módulos.
4. Para um padrão novo, registre uso e motivo no documento correspondente.
5. Use somente dados fictícios em testes, exemplos e capturas (LGPD).
6. Teste a regra ou regressão relevante e revise a tela no celular e no desktop.
7. Use o [checklist de funcionalidade](feature-checklist.md) e relate as
   verificações, inclusive o que não pôde ser executado.

## Verificações

| Comando                   | Garantia automática                                                                                                              |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `npm run standards:check` | Documentos obrigatórios, links locais, links de `AGENTS.md`, tokens de cor declarados e nenhuma cor literal fora de `tokens.css` |
| `npm run typecheck`       | TypeScript estrito                                                                                                               |
| `npm run lint`            | ESLint, regras de hooks, React Refresh e controles oficiais                                                                      |
| `npm test`                | Testes do verificador de padrões (`node --test`) e suítes Vitest                                                                 |
| `npm run build`           | Compilação, PWA e service worker                                                                                                 |
| `npm run check`           | Todos os passos acima, parando no primeiro erro                                                                                  |
| `npm run format:check`    | Formatação Prettier, sem reescrever arquivos                                                                                     |

O [CI](../../.github/workflows/quality.yml) executa `npm ci`, `npm run check` e
`npm run format:check` em push e pull request.

## Regra ESLint `design-system/official-controls`

Definida em [design-system.mjs](../../scripts/eslint/design-system.mjs). No TSX
de `src` (exceto testes), impede:

- `<button>` sem `type` explícito;
- `<select>` fora de `SelectInput.tsx`;
- `input type="date"`, `month`, `week`, `time` ou `datetime-local` fora de
  `DateInput.tsx`;
- `input type="number"` em qualquer arquivo;
- cores literais (hex, `rgb()`, `hsl()`...) em `style`.

Exceção exige comentário no código com o motivo, registro na documentação e
revisão. Não desative a regra para um módulo inteiro.

## O que depende de revisão humana

Os testes jsdom não medem layout, alinhamento nem contraste. Revise no navegador
celular e desktop, texto longo, zoom, estados de vazio, erro, carregamento e
desabilitado. Sem navegador disponível, relate a limitação.
