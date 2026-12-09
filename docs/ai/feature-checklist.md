# Checklist antes de finalizar

Marque como não aplicável, com motivo, o item que não corresponder à tarefa.
Referências: [regras](development-rules.md), [Git](git-workflow.md) e
[catálogo](../design-system/components.md).

- [ ] Li `AGENTS.md`, os guias pertinentes e o código equivalente.
- [ ] Verifiquei status, branch e alterações preexistentes antes de editar.
- [ ] Trabalhei fora da `main`, numa branch com prefixo e nome descritivo.
- [ ] Preservei alterações anteriores, conteúdo staged e arquivos não rastreados.
- [ ] Reutilizei componentes e tokens; não criei cópia para a mesma função.
- [ ] A ação principal usa `ActionButton`; ações equivalentes têm o mesmo tamanho.
- [ ] Cada campo segue [Qual controle usar](../design-system/components.md#qual-controle-usar).
- [ ] Cores e espaçamentos vêm de `tokens.css`.
- [ ] A tela funciona de 320 px ao desktop, com texto longo e zoom.
- [ ] Teclado, foco, rótulos, erros e movimento reduzido estão corretos.
- [ ] Estados de vazio, carregamento, erro e desabilitado estão claros.
- [ ] Gravações passam por `useAppState`; a tela só confirma após gravar.
- [ ] Mudança de formato (após a primeira publicação) tem versão, migração e teste.
- [ ] Usei somente dados fictícios em testes, exemplos e capturas.
- [ ] Nenhum dado é enviado a serviço externo nem registrado no console.
- [ ] Executei `npm run check` e `npm run format:check`; registrei falhas e limitações.
- [ ] Não declarei testes aprovados sem executá-los nem enfraqueci validações.
- [ ] Revisei o diff, o staging e os arquivos não rastreados.
- [ ] Commits em Conventional Commits, separados por responsabilidade, sem créditos de IA.
- [ ] Não fiz push, PR, merge/rebase ou exclusão de branch sem autorização.
- [ ] Atualizei a documentação se um padrão oficial mudou.
- [ ] O relatório final informa branch, verificações, commits com hashes, estado do Git e pendências.
