# Checklist de revisão

Referências: [arquitetura](../architecture/README.md),
[persistência](../architecture/persistence.md),
[design system](../design-system/README.md),
[regras](development-rules.md) e [Git](git-workflow.md).

- [ ] O escopo atende ao pedido, sem refatoração ou dependência sem motivo.
- [ ] A branch tem prefixo e nome adequados; a `main` não foi alterada.
- [ ] Componentes reutilizados; nenhuma cópia para a mesma função.
- [ ] Tokens novos têm finalidade e contraste documentados.
- [ ] Nenhum `input type="number"`; datas, escolhas, quantidades e dinheiro usam os controles oficiais.
- [ ] Layout revisado no celular e no desktop, ou limitação registrada.
- [ ] Rótulos, teclado, foco, erros, vazio e carregamento corretos.
- [ ] Gravação só por `useAppState`; `shared` não grava estado de domínio.
- [ ] Dados existentes preservados; sem limpeza de storage; migração testada quando o formato mudou.
- [ ] Somente dados fictícios em testes e documentação; nenhum envio externo de dados.
- [ ] `npm run check` e `npm run format:check` executados, com resultados registrados.
- [ ] Execução local não apresentada como aprovação do CI remoto.
- [ ] Supressões de lint pontuais e justificadas.
- [ ] Documentação e links atualizados junto com qualquer mudança de padrão.
- [ ] Commits só com mudanças da tarefa, em Conventional Commits, sem créditos de IA.
- [ ] Nenhum push, PR, merge/rebase ou exclusão de branch sem autorização; nenhum force push.

Não aprove pela aparência de um trecho isolado nem só pelo sucesso do build.
Confira se a alteração afeta outras telas pela cascata do CSS.
