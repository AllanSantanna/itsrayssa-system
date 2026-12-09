# Regras obrigatórias: ItsRayssa System

Leia este arquivo antes de modificar o projeto. Ele vale para todo o repositório.
O índice oficial da documentação é [docs/README.md](docs/README.md).

O ItsRayssa System é a área de trabalho de uma professora de inglês: alunos,
contratos, aulas, lições e mensalidades. A usuária não é técnica; cada tela deve
ser simples, rápida no celular e clara sobre o que foi salvo.

## Regras

1. Consulte a documentação pertinente antes de implementar:
   [design system](docs/design-system/README.md),
   [arquitetura](docs/architecture/README.md),
   [persistência](docs/architecture/persistence.md) e
   [regras de desenvolvimento](docs/ai/development-rules.md).
2. Analise componentes e estilos existentes antes de criar novos. Reutilize os
   componentes e os tokens de cor, espaçamento e tipografia de
   [tokens.css](src/shared/styles/tokens.css).
3. Para a ação principal de uma tela ou painel, use `ActionButton`; para as
   demais, `Button`. Consulte o [catálogo](docs/design-system/components.md)
   e não crie uma versão própria quando houver componente adequado.
4. Escolha o controle pelo tipo do dado, seguindo a tabela
   [Qual controle usar](docs/design-system/components.md#qual-controle-usar):
   datas usam `DateInput` (calendário próprio, nunca o seletor do navegador),
   telefones usam `PhoneInput`, escolhas curtas usam `ChoiceGroup` e longas
   `SelectInput`, quantidades inteiras usam `NumberStepper`, dinheiro usa
   `MoneyInput`. Nunca use `input type="number"`.
   O ESLint (`design-system/official-controls`) bloqueia os desvios.
5. Não use cores literais fora de `tokens.css` (o `standards:check` verifica).
   Não crie estilos diferentes para a mesma função nem altere regras globais para
   corrigir um caso isolado. Evite refatorações fora do escopo.
6. Preserve a arquitetura, os limites entre módulos e o TypeScript estrito
   (`strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`). Evite
   dependências novas quando as ferramentas existentes bastarem.
7. Preserve os dados da professora. Toda gravação passa por `useAppState`; não
   limpe o IndexedDB, não redefina o estado e não grave por fora do repositório.
   Depois da primeira publicação, toda mudança de formato exige migração testada.
8. **Dados pessoais (LGPD):** o sistema guarda nome, contato, e-mail,
   aniversário e pagamentos de pessoas reais. Use somente dados fictícios em
   testes, exemplos, capturas e documentação. Não envie dados a serviços
   externos, não registre dados pessoais no console e não adicione rastreamento
   ou análise de uso sem decisão explícita registrada em
   [visão do produto](docs/product/overview.md).
9. Mantenha responsividade (a partir de 320 px), navegação por teclado, rótulos,
   foco visível e contraste mínimo da WCAG 2.2 AA.
10. Execute as verificações e relate falhas e limitações: `npm run check`
    (reúne `standards:check`, `typecheck`, `lint`, `test` e `build`) e
    `npm run format:check`. Não declare testes aprovados sem executá-los nem
    enfraqueça testes para obter aprovação. Registre o que não foi executado.
11. Atualize a documentação quando alterar um padrão oficial. Não desative
    validações para acomodar uma inconsistência; justifique exceções locais.
12. Antes de finalizar, use os checklists de
    [implementação](docs/ai/feature-checklist.md) e
    [revisão](docs/ai/review-checklist.md).

**Prioridade:** em conflito entre uma implementação nova e os padrões
documentados, preserve o padrão existente, salvo quando a tarefa pedir
explicitamente a mudança. Uma instrução explícita do responsável pelo projeto
prevalece sobre estas convenções. Divergências entre código e documentação
devem ser apontadas e resolvidas no menor escopo possível.

## Regra obrigatória: Novidades da versão e publicação

O catálogo de Novidades da versão
([releases.ts](src/app/whats-new/releases.ts)) só é atualizado na preparação
de uma publicação no GitHub Pages, nunca durante o desenvolvimento de uma
funcionalidade (exceto em tarefas sobre o próprio sistema de novidades). Cada
push na `main` publica o site.

Quando o responsável pedir publicação, merge ou deploy, mesmo sem citar as
novidades: identificar a última versão publicada, comparar o que será
publicado, definir a nova versão SemVer (`package.json` e
`package-lock.json`), criar **uma** entrada no catálogo com textos curtos para
a professora (ou registrar a decisão em
`docs/product/release-notes-decision.json` quando nada for perceptível),
executar `npm run release-notes:check` com as demais verificações e incluir
tudo na mesma publicação. Guia completo:
[Novidades da versão](docs/product/release-notes.md).

## Fluxo obrigatório de desenvolvimento e Git

Detalhes e comandos no [guia de Git](docs/ai/git-workflow.md).

- `main` é a versão estável. Nunca implemente diretamente nela: use uma branch
  por funcionalidade ou conjunto de alterações relacionadas, com nome
  `feat/`, `fix/`, `refactor/`, `docs/` ou `chore/` seguido de descrição.
- Antes de começar, execute `git status`, identifique a branch e preserve
  alterações locais e arquivos não rastreados.
- Commits em Conventional Commits (`feat(students): add student form`),
  separados por responsabilidade, com staging seletivo e revisão do conteúdo
  staged. Sem commits vazios ou artificiais.
- Autoria: o autor do commit é a pessoa responsável, com o nome e e-mail do Git
  dela. Não adicione `Co-Authored-By` de ferramentas de IA nem rodapés
  "Generated with" em commits.
- Não execute `git push`, abra Pull Request, faça merge/rebase ou exclua branches
  sem autorização explícita para a operação. Force push e comandos destrutivos
  são proibidos. Autorização para implementar não autoriza publicar.
- O relatório final informa branch, verificações e limitações, commits (com
  hashes), estado final do Git e pendências.
