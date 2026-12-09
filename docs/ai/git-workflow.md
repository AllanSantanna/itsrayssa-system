# Fluxo de Git

Detalha as regras de [AGENTS.md](../../AGENTS.md). `main` é a versão estável;
toda alteração, inclusive documentação e manutenção, é feita numa branch.

## Iniciar uma tarefa

```bash
git status --short --branch
git status --porcelain=v1 --untracked-files=all
git branch --show-current
git branch -vv
```

Registre a branch inicial e as alterações preexistentes. Com remoto configurado,
confira a sincronização sem integrar nada:

```bash
git fetch origin
git rev-list --left-right --count main...origin/main
```

`0 0` indica `main` e `origin/main` iguais. Se houver divergência ou trabalho
local, relate e peça autorização antes de qualquer merge ou rebase.

## Branches

Uma branch por funcionalidade ou conjunto relacionado, partindo da `main`
atualizada:

```bash
git switch main
git switch -c feat/cadastro-de-alunos
```

Prefixos: `feat/`, `fix/`, `refactor/`, `docs/`, `chore/`.

## Commits

- Conventional Commits: `feat(students): add student form`,
  `fix(backup): keep copy before restore`, `docs(agents): update rules`.
- Um commit por responsabilidade, com seus testes e documentação.
- Staging seletivo (`git add <arquivo>` ou `git add -p`) e revisão com
  `git diff --staged` antes de cada commit.
- O autor é a pessoa responsável. Sem `Co-Authored-By` de IA nem rodapés
  "Generated with".
- Nunca versione backups, `.env` ou credenciais (o `.gitignore` bloqueia
  `*backup*.json` e `.env*`).

## Preparar uma publicação

Cada push na `main` publica no GitHub Pages
([pages.yml](../../.github/workflows/pages.yml)). Por isso a `main` só recebe
publicações preparadas. **Atualizar as Novidades da versão faz parte da
publicação, não do desenvolvimento:** branches de funcionalidade não alteram o
catálogo (salvo tarefas do próprio sistema de novidades). Quando o responsável
autorizar uma publicação, siga o
[guia de Novidades da versão](../product/release-notes.md) numa branch
`chore/release-X.Y.Z`, criada a partir da `main` e com as branches a publicar
integradas, e complete antes do commit final:

- [ ] Identificar a última versão publicada (última tag `vX.Y.Z` e último
      deploy bem-sucedido).
- [ ] Comparar os commits a publicar
      (`git log --oneline --no-merges <publicada>..HEAD`).
- [ ] Definir a nova versão SemVer e atualizá-la no `package.json` e no
      `package-lock.json` (`npm install --package-lock-only`).
- [ ] Criar uma única entrada no catálogo para a publicação, ou registrar em
      `docs/product/release-notes-decision.json` que não há novidade perceptível.
- [ ] Executar `npm run check`, `npm run format:check`,
      `npm run release-notes:check`, `npm run build:pages` e
      `npm run check:pages`.
- [ ] Fazer o commit `chore(release): publish version X.Y.Z`.
- [ ] Com autorização, enviar a branch e abrir o Pull Request para a `main`.
      O merge é feito pelo responsável, depois da revisão e do CI aprovados.
- [ ] Depois do deploy, e com autorização, criar a tag anotada `vX.Y.Z` no
      commit publicado da `main` e enviar só a tag.

## Publicar e integrar

- `git push`, Pull Request, merge, rebase e exclusão de branch exigem
  autorização explícita para cada operação.
- Proibidos: `git push --force`, `--force-with-lease`, `reset --hard` em
  trabalho alheio e reescrita do histórico da `main`.
- Antes de pedir a integração: `npm run check` e `npm run format:check`
  aprovados, diff revisado e checklists preenchidos.

## Relatório final

Informe branch, arquivos alterados, verificações e limitações, commits (com
hashes), estado final do Git e pendências.
