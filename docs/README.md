# Documentação oficial

Entrada para agentes e pessoas: [AGENTS.md](../AGENTS.md). Estes documentos
descrevem o que está implementado; propostas futuras aparecem identificadas como
propostas.

| Tarefa                                     | Consultar                                              |
| ------------------------------------------ | ------------------------------------------------------ |
| Entender o produto, as fases e as decisões | [Visão do produto](product/overview.md)                |
| Botões, campos, cores, telas               | [Design system](design-system/README.md)               |
| Módulos, estado e navegação                | [Arquitetura](architecture/README.md)                  |
| Gravação, migração e backup                | [Persistência](architecture/persistence.md)            |
| Nomes, tipos e organização do código       | [Convenções](architecture/conventions.md)              |
| Fluxo de implementação e verificações      | [Regras de desenvolvimento](ai/development-rules.md)   |
| Branches, commits e proteção da main       | [Fluxo de Git](ai/git-workflow.md)                     |
| Publicar uma versão e escrever novidades   | [Novidades da versão](product/release-notes.md)        |
| Encerrar uma implementação                 | [Checklist de funcionalidade](ai/feature-checklist.md) |
| Revisar uma mudança                        | [Checklist de revisão](ai/review-checklist.md)         |

## Origem das regras

As regras de organização (documentação obrigatória, verificações automáticas,
controles oficiais por tipo de dado, tokens, checklists e fluxo de Git) seguem o
modelo adotado no projeto Life RPG, do mesmo responsável. Nenhum código foi
compartilhado: componentes, estilos e persistência foram escritos para este
projeto.

## Manutenção

Os valores visuais vêm de [tokens.css](../src/shared/styles/tokens.css); os
documentos explicam o uso. Uma mudança de padrão atualiza código, documento e,
quando aplicável, validação. Não copie conteúdo entre documentos: faça links.

`npm run standards:check` verifica a presença destes documentos, os links locais,
os links obrigatórios de `AGENTS.md`, os tokens de cor usados no CSS e a ausência
de cores literais fora de `tokens.css`.
