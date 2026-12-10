# Arquitetura atual

Aplicação única Vite + React, sem backend. A decisão de guardar dados só no
aparelho está na [visão do produto](../product/overview.md); os detalhes de
gravação, em [persistência](persistence.md). Convenções de código em
[conventions.md](conventions.md).

```text
src/
  app/                 Composição, estado canônico, comandos, rotas e navegação
    whats-new/         Catálogo e janela de Novidades da versão
    mascot/            Kiwi, o mascote: desenho, avisos e preferência
    seasons/           Enfeites de época: datas, preferência e desenhos
  modules/             Telas e regras por domínio
    students/          Cadastro (manual ou por contrato PDF), lista e ficha
    lessons/           Relatório de aula e histórico
    curriculum/        Catálogo de lições e progresso por aluno
    schools/           Cadastro, lista e ficha das escolas de inglês
    billing/           Mensalidades, férias, pagamentos das escolas e notas fiscais
    dashboard/         Início: reúne o que pede ação
    settings/          Backup, restauração, proteção do armazenamento e aparência
  shared/
    components/        Controles e elementos visuais reutilizados
    forms/             Field, Form e leitores de FormData
    dates/             Datas civis e formatação
    money/             Dinheiro em centavos
    storage/           Repositório transacional (IndexedDB)
    theme/             Modo claro/escuro, paleta de cores e seus controles
    styles/            tokens.css (fonte única) e index.css
  test/                Configuração dos testes
docs/                  Regras oficiais
scripts/               Verificadores (padrões, build do Pages, novidades) e regra ESLint
```

## Fluxo de dados

```mermaid
flowchart LR
  UI[Tela] -->|commit| HOOK[useAppState]
  HOOK -->|save com revisão| REPO[Repositório IndexedDB]
  REPO -->|saved, conflict ou failed| HOOK
  HOOK -->|dados confirmados| UI
```

- [App.tsx](../../src/app/App.tsx) monta o shell, trata carregamento, dados
  protegidos e armazenamento indisponível, e escolhe a tela.
- [useAppState](../../src/app/useAppState.ts) é o único ponto de gravação. A tela
  só muda depois que o IndexedDB confirma.
- Módulos recebem dados e `commit`/`replaceAll` por props e alteram o estado só
  por funções puras de [commands.ts](../../src/app/commands.ts). Componentes de
  `shared` não gravam estado nem conhecem regras de domínio.
- Modelos (`model.ts`) são funções puras e testadas
  ([domain.test.ts](../../src/app/domain.test.ts)). Um modelo pode usar o modelo
  de que deriva: `billing` usa `students` (contrato) e `curriculum` usa
  `lessons` (lições feitas) e o tipo `Student` (materiais do aluno).
- Telas agregadoras podem importar componentes públicos de outros módulos: o
  `dashboard` e a ficha do aluno (`students/StudentPage`), que reúne aulas,
  lições e financeiro. O formulário de aula usa o catálogo de `curriculum`.
  Fora isso, o que for comum vai para `shared`.

## Navegação

[routes.ts](../../src/app/routes.ts) define as telas (`Route`), seus caminhos e a
leitura da URL; [useRouter](../../src/app/useRouter.ts) usa a History API.
Links internos usam `AppLink` (um `<a href>` real) e as telas navegam com
`useNavigation().navigate`. Cada tela aceita acesso direto, recarga e
Voltar/Avançar. Ao navegar, o foco vai para o título (h1) da nova tela; depois
de salvar, `navigate(rota, { replace: true, flash })` mostra a confirmação no
topo da próxima tela. Caminho desconhecido volta ao Início sem criar histórico.

| Caminho                                            | Tela                              |
| -------------------------------------------------- | --------------------------------- |
| `/`                                                | Início                            |
| `/alunos`, `/alunos/novo`                          | Lista e cadastro                  |
| `/alunos/:id` (`/aulas`, `/licoes`, `/financeiro`) | Ficha do aluno e suas abas        |
| `/alunos/:id/editar`                               | Edição do aluno                   |
| `/aulas/nova`, `/alunos/:id/aulas/nova`            | Registrar aula (com ou sem aluno) |
| `/alunos/:id/aulas/:aula`                          | Editar aula                       |
| `/licoes`                                          | Catálogo de lições                |
| `/financeiro`, `/financeiro/AAAA-MM`               | Mensalidades do mês               |
| `/configuracoes`                                   | Backup e proteção dos dados       |

A navegação só aparece com os dados carregados; com dados protegidos ou
armazenamento indisponível, a tela mostra o aviso e, quando possível, a
restauração de backup.

## PWA

O `vite-plugin-pwa` gera manifesto e service worker com cache só dos arquivos do
app (abrir sem internet). O service worker nunca guarda nem envia dados. Uma
versão nova fica aguardando até as abas antigas fecharem (`registerType:
'prompt'`), sem tocar no IndexedDB.

## Dependências e riscos conhecidos

Situação em 08/12/2026, versões atuais de cada ferramenta:

- `npm audit` aponta 4 vulnerabilidades moderadas em `glob`/`minimatch`, trazidas
  por `vite-plugin-pwa` > `workbox-build`. Afetam só a geração do service worker
  no build, com caminhos do próprio projeto; não entram no app publicado. A
  correção sugerida (`npm audit fix --force`) rebaixaria o plugin e não se
  justifica. Reavaliar quando o `workbox-build` atualizar o `glob`.
- `pdfjs-dist` (pdf.js, Mozilla) lê o texto do contrato em PDF no próprio
  aparelho, para a importação opcional do cadastro. É carregado só quando a
  professora escolhe um PDF (pacote separado), roda num worker e o arquivo nunca
  é enviado nem guardado. Exige Node 22.13 ou superior para instalar.
- TypeScript fica em 5.9 porque o `typescript-eslint` ainda não suporta o 7.
