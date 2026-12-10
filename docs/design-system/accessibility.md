# Acessibilidade

Meta: WCAG 2.2 nível AA.

- Botões para ações e links para navegação. Todo `<button>` declara `type`
  (o ESLint verifica); `ActionButton` e `Button` usam `type="button"` por padrão.
- Link "Pular para o conteúdo", `<main id="conteudo">` e foco no h1 ao navegar
  (`PageHeader` + `useRouter`).
- Toque mínimo de 44 px em botões, campos e itens de navegação.
- Foco sempre visível: contorno de 2 px em `--color-focus`. Não remova `outline`
  sem substituto equivalente.
- Todo campo tem rótulo visível via `Field` (`htmlFor`/`id`). Placeholder não é
  rótulo. A dica fica fora do rótulo e é associada por `aria-describedby`.
- Erros: `Form` marca o campo com `aria-invalid`, associa a mensagem e foca o
  campo; a mensagem usa `role="alert"`.
- Avisos de resultado usam `Notice` com `live` (`role="status"`; erros,
  `role="alert"`).
- Estado nunca só por cor: `Notice` sempre tem ícone e texto.
- Diálogos (`ConfirmDialog`): título associado, foco inicial na opção segura,
  Esc cancela e o foco volta para quem abriu.
- Ícones são decorativos (`aria-hidden`); botões só com ícone precisam de
  `aria-label` (ex.: "Aumentar dia do pagamento" no `NumberStepper`).
- `prefers-reduced-motion: reduce` desliga animações e transições.
  **Exceção (10/12/2026):** o Kiwi continua animado quando a pessoa escolhe
  “Sempre animado” em Configurações > Aparência (`data-motion="always"`, que a
  regra global de [index.css](../../src/shared/styles/index.css) exclui). É uma
  escolha explícita e reversível; o padrão, “Seguir o aparelho”, mantém o Kiwi
  parado. Motivo: no Windows, desligar “Efeitos de animação” (comum para deixar
  o computador mais leve) ativa essa preferência em todos os sites.
- Contraste conferido em [cores](colors.md).

Testing Library verifica papéis, nomes, descrições e foco. Não há auditoria
automática completa de contraste ou leitor de tela: revise manualmente e não
declare conformidade só porque os testes passaram.
