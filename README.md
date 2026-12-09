# ItsRayssa System

Sistema de acompanhamento para aulas particulares de inglês: alunos, contratos,
relatórios de aula, lições e mensalidades. Funciona no navegador do celular ou
do computador e pode ser instalado na tela inicial (PWA).

> **Os dados ficam só no aparelho.** Não há servidor nem conta. Use
> Configurações > Fazer backup com frequência e guarde o arquivo num local
> privado: ele contém dados pessoais dos alunos.

## Situação

| Área                       | Situação                                             |
| -------------------------- | ---------------------------------------------------- |
| Fundação e persistência    | Implementada                                         |
| Alunos e ficha             | Implementada                                         |
| Aulas e lições             | Implementada                                         |
| Financeiro e Início        | Implementada                                         |
| Tema claro e escuro        | Implementado                                         |
| Importação de contrato PDF | Implementada; ajuste fino aguarda modelo de contrato |
| Publicação                 | GitHub Pages, com versão e novidades                 |

Detalhes em [visão do produto](docs/product/overview.md).

## Desenvolvimento

Requer Node.js 22.13 ou superior e npm 10 ou superior.

```bash
npm ci
npm run dev        # http://127.0.0.1:5180
npm run check      # padrões, tipos, lint, testes e build
npm run format:check
```

## Publicação

O sistema é publicado no GitHub Pages em
<https://allansantanna.github.io/itsrayssa-system/> a cada push na `main`, com
versão SemVer e janela de Novidades da versão. Processo em
[Novidades da versão](docs/product/release-notes.md).

Antes de contribuir, leia [AGENTS.md](AGENTS.md) e o
[índice da documentação](docs/README.md).

## Tecnologias

| Camada     | Tecnologia                                                                |
| ---------- | ------------------------------------------------------------------------- |
| Interface  | React 19, TypeScript estrito, Vite 8, CSS com tokens                      |
| Dados      | IndexedDB transacional, backup manual em arquivo JSON                     |
| Instalação | PWA (`vite-plugin-pwa`, Workbox), só arquivos do app em cache             |
| Testes     | Vitest 5, Testing Library, jsdom, fake-indexeddb                          |
| Qualidade  | ESLint (com regra própria de controles), Prettier, verificador de padrões |
