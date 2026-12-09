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
