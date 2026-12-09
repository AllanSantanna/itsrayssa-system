# Novidades da versão e publicação

Regra permanente do ItsRayssa System, no mesmo modelo do Life RPG. Resumo em
[AGENTS.md](../../AGENTS.md); etapas de Git em
[Preparar uma publicação](../ai/git-workflow.md#preparar-uma-publicação).

**Atualizar as Novidades da versão faz parte do processo de publicação, não do
processo de desenvolvimento.** Várias funcionalidades são desenvolvidas e
commitadas separadamente; ao preparar uma publicação no GitHub Pages, as
mudanças desde a última versão publicada são reunidas em **uma única entrada**.

## Quem atualiza e quando

| Momento                                     | Quem                      | O que fazer com o catálogo                                               |
| ------------------------------------------- | ------------------------- | ------------------------------------------------------------------------ |
| Desenvolvimento de funcionalidade/correção  | Quem implementa           | Não alterar. Descrever as mudanças nos commits.                          |
| Tarefa sobre o próprio sistema de novidades | Quem implementa           | Pode alterar, no escopo da tarefa.                                       |
| Publicação, merge ou deploy autorizado      | Quem prepara a publicação | Revisar sempre, mesmo sem pedido; criar uma entrada, se houver novidade. |

Nenhuma automação escreve no catálogo. O deploy da `main` apenas confirma que
houve uma decisão ([verificação automática](#verificação-automática)).

## Onde fica

| Item                            | Caminho                                                                                                                            |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Catálogo (fonte única)          | [releases.ts](../../src/app/whats-new/releases.ts)                                                                                 |
| Validação do catálogo           | [releases.test.tsx](../../src/app/whats-new/releases.test.tsx)                                                                     |
| Decisão da janela               | [presentation.ts](../../src/app/whats-new/presentation.ts) e [useWhatsNew.ts](../../src/app/whats-new/useWhatsNew.ts)              |
| Versão já vista neste navegador | [whatsNewPreference.ts](../../src/app/whats-new/whatsNewPreference.ts) (`itsrayssa-system:whats-new`)                              |
| Verificação da decisão          | [check-release-notes.mjs](../../scripts/check-release-notes.mjs) (`npm run release-notes:check`)                                   |
| Declaração "sem novidades"      | `docs/product/release-notes-decision.json` (criado só quando necessário)                                                           |
| Deploy do GitHub Pages          | [pages.yml](../../.github/workflows/pages.yml): cada push na `main` publica em `https://allansantanna.github.io/itsrayssa-system/` |

## 1. Identificar a última versão publicada

Cada push na `main` publica pelo `pages.yml`. A última versão publicada é o
commit do último deploy bem-sucedido, normalmente `origin/main`:

```bash
git fetch origin
gh run list --workflow pages.yml --branch main --status success --limit 1 \
  --json headSha,createdAt
```

Confira também a última entrada de `releases.ts` e a última tag `vX.Y.Z`.

## 2. Comparar o que será publicado

```bash
git log --oneline --no-merges <publicada>..HEAD
git diff --stat <publicada>...HEAD -- src public index.html
npm run release-notes:check -- <publicada>
```

| Tipo de mudança                                              | Vai para as novidades?             |
| ------------------------------------------------------------ | ---------------------------------- |
| Funcionalidade nova, tela nova, novo registro ou atalho      | Sim                                |
| Melhoria visual ou de uso que a professora percebe           | Sim, agrupada                      |
| Correção de problema que existia na versão publicada         | Sim, se for relevante              |
| Testes, documentação, auditorias, CI, refatoração sem efeito | Não                                |
| Correção de algo introduzido e corrigido na mesma publicação | Não; descreva só o resultado final |

## 3. Criar a entrada da publicação

1. Acrescente **uma** entrada ao final de `releases`, com `id` novo
   `AAAA-MM-DD` (data da preparação, maior que a última) e `version` igual à
   nova versão SemVer. Nunca altere entradas já publicadas.
2. Agrupe as mudanças por área (`groups`: Alunos, Aulas, Financeiro...),
   juntando funcionalidades relacionadas em um item. Prefira de 2 a 6 itens.
3. Cada item tem `id` único em todo o catálogo, título de até 32 caracteres,
   descrição de 21 a 140 caracteres e um ícone existente.
4. Escreva para a professora: o que ela pode fazer agora, não como foi feito.
   Sem hashes, nomes de branch, `IndexedDB`, `localStorage` ou termos de código
   (o teste recusa vários deles), sem travessão nem meia-risca.
5. Leia as entradas anteriores: nada já anunciado volta a aparecer.

Uma publicação gera no máximo uma entrada, independentemente do número de
branches, commits ou Pull Requests integrados.

## Versionamento (SemVer)

Toda publicação recebe um número [SemVer](https://semver.org/lang/pt-BR/)
`MAJOR.MINOR.PATCH`. A primeira publicação é a 1.0.0.

| Incremento | Quando usar                                                                                                            | Exemplo       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- | ------------- |
| MAJOR      | Mudança incompatível: dados que uma versão anterior não lê de volta sem conversão manual, ou remoção de funcionalidade | 1.2.0 → 2.0.0 |
| MINOR      | Funcionalidade nova ou ampliada, compatível com os registros existentes                                                | 1.2.0 → 1.3.0 |
| PATCH      | Só correções ou melhorias internas, sem funcionalidade nova                                                            | 1.2.0 → 1.2.1 |

A versão do app é independente de `APP_STATE_VERSION` (formato dos registros):
uma nova versão de armazenamento com migração automática não exige MAJOR.

Na preparação de cada publicação:

1. Defina o incremento a partir das mudanças comparadas.
2. Atualize `version` no `package.json` e execute
   `npm install --package-lock-only` para o `package-lock.json` acompanhar.
3. Com novidades, a entrada do catálogo usa a mesma `version`. Publicações só
   técnicas (PATCH) sobem a versão sem entrada nova.
4. Depois da integração na `main`, e com autorização, crie a tag anotada no
   commit publicado (`git tag -a v1.1.0 -m "ItsRayssa System 1.1.0"`) e envie
   só a tag (`git push origin v1.1.0`).

A versão aparece em Configurações > Sobre o sistema, que também reabre as
novidades da última entrada. `releases.test.tsx` exige SemVer válido, versões
estritamente crescentes e `package.json` nunca atrás da última entrada.

## Publicações exclusivamente técnicas

Sem mudança perceptível, **não crie entrada** (nenhuma janela abre). Quando
`npm run release-notes:check` acusar arquivos do aplicativo mesmo assim,
registre a decisão no mesmo commit de preparação:

```json
{
  "decision": "no-user-facing-changes",
  "reviewedAt": "2027-01-10",
  "reason": "Somente melhorias internas de desempenho, sem mudança percebida."
}
```

`decision` também aceita `covered-by-existing-release`, com
`"release": "AAAA-MM-DD"` de uma entrada existente, para uma publicação que só
ajusta algo já descrito por ela.

## Verificação automática

`scripts/check-release-notes.mjs` compara uma base com o `HEAD`:

- Sem mudança em `src` (exceto testes e `.md`), `public` ou `index.html`:
  passa sem exigência.
- Com mudança no aplicativo: passa se `releases.ts` foi alterado **ou** se
  `docs/product/release-notes-decision.json` foi alterado no intervalo com uma
  decisão válida. Uma declaração antiga, sem alteração, não vale de novo.

Roda apenas na publicação: no `pages.yml`, em push na `main`, antes do deploy,
com base no commit publicado anteriormente. O primeiro push da `main` não tem
base e passa. Localmente, a base padrão é `origin/main`; outra base:
`npm run release-notes:check -- <ref>`.

## Exibição única da janela

- A janela abre uma vez por entrada nova para quem já usava o sistema (já viu
  uma entrada anterior ou já tem alunos), depois que os dados foram carregados
  e só no Início: nunca interrompe um formulário.
- Instalação nova registra a versão atual sem abrir.
- Fecha por "Começar a usar" ou pelo Esc. A versão vista só é gravada ao fechar
  e nunca regride. Ela fica no `localStorage`, não contém dados de alunos e não
  entra no backup.

## GitHub Pages

- O build de publicação é `npm run build:pages` (modo `pages`, base
  `/itsrayssa-system/`, saída em `dist-pages`). O `404.html` é uma cópia do
  `index.html`, para que links diretos como `/itsrayssa-system/alunos` abram o
  sistema.
- `npm run check:pages` recusa no build: arquivos ocultos ou `.env`, mapas de
  código, fontes TypeScript, caminhos fora da base, manifesto com escopo
  errado, ausência do service worker e padrões de segredo.
- Os dados continuam só no aparelho: o site publicado é estático e não envia
  nada ao GitHub. Cada navegador e cada aparelho tem os próprios dados; para
  trocar de aparelho, use o backup.

## Testar antes de publicar

```bash
npm run check
npm run format:check
npm run release-notes:check -- <publicada>
npm run build:pages && npm run check:pages
```

Confirmação manual quando houver entrada nova, com dados fictícios:

1. Grave em `itsrayssa-system:whats-new` a entrada anterior:
   `{ "version": 1, "data": { "seen": "<id anterior>" } }`.
2. Recarregue no Início: a janela abre com a nova entrada; feche.
3. Recarregue de novo: a janela **não** reabre.
4. Em navegador sem alunos nem preferência, a janela não abre.
