# Catálogo de componentes

Todos em [src/shared/components](../../src/shared/components) e
[src/shared/forms](../../src/shared/forms), com testes em
[components.test.tsx](../../src/shared/components/components.test.tsx). Links
internos usam `AppLink` ([src/app/AppLink.tsx](../../src/app/AppLink.tsx)).

## Ações

| Necessidade                         | Componente                                                       | Observações                                                      |
| ----------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------- |
| Ação principal da tela ou do cartão | `ActionButton`                                                   | 160 × 44 px; `type="button"` por padrão; sem `className`/`style` |
| Ação alternativa                    | `Button` (`variant="secondary"`)                                 | Borda forte, fundo da superfície                                 |
| Ação irreversível                   | `Button` (`variant="danger"`)                                    | Sempre dentro de `ConfirmDialog`                                 |
| Ação discreta                       | `Button` (`variant="text"`)                                      | Ex.: Editar, Excluir em listas, Desfazer                         |
| Link interno com visual de botão    | `AppLink` com `className="button button--text"` ou `--secondary` | Navega sem recarregar                                            |
| Link externo com visual de botão    | `ButtonLink`                                                     | WhatsApp, telefone, e-mail, caderno; `http(s)` abre em nova aba  |
| Botão só com ícone                  | `.icon-button` com `aria-label`                                  | Tema, navegação de mês                                           |
| Confirmar exclusão ou substituição  | `ConfirmDialog`                                                  | Foco inicial em Cancelar, Esc cancela, foco volta ao gatilho     |
| Formulário curto sobre a tela       | `Modal`                                                          | Registrar pagamento, editar lição                                |
| Trocar tema claro/escuro            | `ThemeToggle`                                                    | Já presente na barra superior e na lateral                       |
| Trocar a paleta de cores            | `PaletteChoice`                                                  | Já presente em Configurações > Aparência                         |
| Ocultar ou mostrar valores          | `AmountsToggle`                                                  | Já presente no Início e no Financeiro; ver abaixo                |
| Avisos do mascote                   | `KiwiMascot` (liga/desliga com `MascotChoice`)                   | Já presente na lateral e na barra superior; ver abaixo           |

Em listas com várias ações iguais, dê a cada botão um `aria-label` com o
contexto (ex.: “Registrar pagamento: Ana, dezembro de 2026”).

### Ocultar valores

[AmountsToggle](../../src/shared/money/AmountsToggle.tsx) é o botão de olho, como
nos aplicativos de banco, para mostrar o sistema a alguém sem revelar ganhos.

- **Onde:** no Início (Resumo do mês) e no cabeçalho do Financeiro. A escolha
  vale para o sistema todo, inclusive as fichas de aluno e de escola, e fica só
  no aparelho (`itsrayssa-system:amounts`; sem escolha salva, os valores
  aparecem).
- **Como exibir dinheiro numa tela:** use `formatCents` de
  [useAmounts](../../src/shared/money/useAmounts.ts), nunca direto de `money.ts`.
  Oculto, todo valor vira `R$ ••••`, sem indicar a grandeza.
- **Exceções:** campos de digitação (`MoneyInput`) mostram o valor, porque a
  professora precisa conferir o que grava. No gráfico, as colunas mantêm as
  proporções entre os meses, sem valores no eixo, na dica, na tabela nem no
  nome acessível.

### Kiwi, o mascote

O Kiwi ([KiwiMascot.tsx](../../src/app/mascot/KiwiMascot.tsx)) é um atalho
amigável para as pendências; os contadores da navegação continuam sendo o aviso
principal.

- **Onde:** na lateral (a partir de 1024 px) fica em pé sobre a faixa de tema;
  na barra superior (celular e tablet), no tamanho que cabe na barra.
- **Movimentos:** respira o tempo todo e, a cada 3 a 7 segundos, sorteia uma
  ação: andar pela faixa (só na lateral), bicar o chão três vezes, olhar para
  trás ou dar dois pulinhos. As animações ficam em `index.css`
  (`data-action` do botão) e as durações em `ACTION_MS` de `KiwiMascot.tsx`.
- **Avisos:** vêm dos mesmos contadores da navegação (hoje, notas fiscais a
  emitir). Com pendência, abre os olhos (que piscam de vez em quando) e mostra
  um balão de HQ com exclamação sobre a cabeça (no celular, atrás das costas,
  porque acima não cabe na barra); o número fica no nome acessível e no balão
  de avisos. Só volta a fechar os olhos quando não há mais pendências. Ao
  clicar, o “!” vira um balão de fala de HQ (contorno e ponta apontando para a
  cabeça, acompanhando onde ele está), com cada aviso e o link para a tela que
  o resolve. Sem
  pendência: “Tudo em dia por aqui!”.
- **Acessibilidade:** é um botão com nome (“Kiwi: 2 avisos”) e `aria-expanded`;
  Esc ou “Fechar” fecham o balão e devolvem o foco; clicar fora também fecha.
  Para quem pede menos movimento no aparelho, ele fica parado (sem respirar,
  andar nem bicar), salvo se a pessoa escolher “Sempre animado” (ver
  [acessibilidade](accessibility.md)). Também para com o balão aberto e com a
  aba escondida.
- **Preferências:** em Configurações > Aparência, “Mostrar o Kiwi”
  (`itsrayssa-system:mascot`; sem escolha salva, aparece) e “Movimento do
  Kiwi”: “Seguir o aparelho” (padrão) ou “Sempre animado”
  (`itsrayssa-system:mascot-motion`). As duas ficam só no aparelho.
- Novos avisos entram pelos contadores da navegação (`navAlertsOf` em
  [App.tsx](../../src/app/App.tsx)), não direto no Kiwi.

### Enfeites de época

Natal, Carnaval e São João enfeitam o mês todo (o Carnaval, o mês da terça de
Carnaval: fevereiro ou março); a Páscoa, do Domingo de Ramos ao Domingo de
Páscoa. As datas ficam em [seasons.ts](../../src/app/seasons/seasons.ts), com a
Páscoa calculada a cada ano. Em cada época, discretos e só decorativos
(`aria-hidden`, sem cliques):

| Época    | Faixa no alto (`SeasonGarland`) | Kiwi                       | Início (`SeasonOrnament`) | Chão do Kiwi (`SeasonGround`) |
| -------- | ------------------------------- | -------------------------- | ------------------------- | ----------------------------- |
| Natal    | Pisca-pisca                     | Gorro                      | Árvore                    | Presentes                     |
| Carnaval | Serpentina e confetes           | Máscara (capelo sem borla) | Máscara com plumas        | Confetes                      |
| Páscoa   | Ovinhos pendurados              | Orelhas de coelho          | Ovos na grama             | Ovinhos                       |
| São João | Bandeirinhas                    | Chapéu de palha            | Balão junino              | Fogueirinha                   |

A faixa ocupa o respiro superior do conteúdo; o enfeite do Início fica no canto
do cartão de boas-vindas, que reserva espaço à direita para o texto; o do chão
fica na lateral, atrás do Kiwi. Em Configurações > Aparência,
[SeasonChoice](../../src/app/seasons/SeasonChoice.tsx) liga ou desliga os
enfeites (`itsrayssa-system:seasonal`, ligados por padrão) e mostra a época
atual ou a próxima.

## Estrutura e conteúdo

| Necessidade                                                       | Componente ou classe                                                                                                                                                                                              |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Título da tela (h1, recebe o foco ao navegar)                     | `PageHeader` (com `back` e `actions`)                                                                                                                                                                             |
| Bloco com título (h2)                                             | `<section className="card">` com `aria-labelledby`                                                                                                                                                                |
| Cabeçalho do cartão com ação ao lado                              | `.card__header`                                                                                                                                                                                                   |
| Subtítulo de um bloco dentro do cartão                            | `h3.card__subtitle`                                                                                                                                                                                               |
| Indicadores numéricos                                             | `StatCard` dentro de `<dl className="stat-grid">`                                                                                                                                                                 |
| Selo de situação (Pago, Atrasado, Inativo)                        | `Badge` (`tone` + texto; nunca só cor)                                                                                                                                                                            |
| Iniciais do aluno                                                 | `Avatar` (decorativo)                                                                                                                                                                                             |
| Lista com avatar, título, metadados e ações                       | `ul.list` > `li.list-row` (`--wrap` no celular)                                                                                                                                                                   |
| Nada para mostrar                                                 | `EmptyState` (explica e oferece o próximo passo)                                                                                                                                                                  |
| Aviso de sucesso, atenção ou erro                                 | `Notice` (`tone`, `live` para anunciar)                                                                                                                                                                           |
| Progresso (lições feitas)                                         | `ProgressBar` (`role="progressbar"` com nome)                                                                                                                                                                     |
| Abas que mudam a URL                                              | `<nav className="tabs">` com `AppLink` e `aria-current`                                                                                                                                                           |
| Pendências de uma seção no menu                                   | Prop `alerts` de `Navigation` (contador `.nav-count` e texto para leitores de tela)                                                                                                                               |
| Filtrar e buscar numa lista                                       | `.toolbar` com `SearchInput` e `ChoiceGroup` (rótulos com a contagem, ex.: “Pagas (3)”)                                                                                                                           |
| Datas com quantidade e situação (vencimentos) e períodos (férias) | `PaymentCalendar` (`.pay-calendar`): tabela com um botão por dia (todos escolhíveis), `aria-label` com a contagem e as férias, legenda; férias com contorno tracejado e ícone de sol; a cor nunca é o único sinal |
| Valores por mês (gráfico)                                         | `IncomeChart`: colunas empilhadas com tokens `--color-chart-*`, legenda, dica no hover e no foco, tabela “Ver em tabela”; sem dois eixos                                                                          |
| Ícones                                                            | `Icon` (decorativo; o texto ao lado nomeia a ação)                                                                                                                                                                |

Tons (`Tone`): `primary`, `success`, `warning`, `error`, `accent`, `neutral`,
aplicados pelas classes `.tone-*` em selos, ícones e avatares.

## Formulários

`Form` lê o `FormData` em `onSubmit`. Leitores de
[formReaders.ts](../../src/shared/forms/formReaders.ts) (`readRequiredText`,
`readDate`, `readCents`, `readInteger`, `readOptionalUrl`) lançam `FieldError`;
o `Form` marca o campo (`aria-invalid` e descrição do erro), foca nele e mostra a
mensagem. `Field` liga rótulo, controle e dica. Agrupe campos em cartões com h2
e use `.form-grid` (2 colunas a partir de 640 px; `.span-2` ocupa a linha).

```tsx
<Form label="Novo aluno" onSubmit={save}>
  <Field label="Dia do pagamento" hint="Dia do mês em que vence.">
    <NumberStepper
      label="dia do pagamento"
      name="paymentDay"
      min={1}
      max={31}
    />
  </Field>
  <div className="form-actions">
    <ActionButton type="submit">Salvar</ActionButton>
  </div>
</Form>
```

### Qual controle usar

Escolha pelo **tipo do dado**, não pela aparência. O ESLint
(`design-system/official-controls`) bloqueia `<select>` e `input type="date"`
fora dos componentes oficiais, e `input type="number"` em qualquer lugar.

| Dado                                                     | Controle oficial                                                     | Nunca use                                               |
| -------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------- |
| Data (aniversário, aula, pagamento, início)              | `DateInput` (calendário do sistema e digitação com máscara)          | Texto livre, `input type="date"` (seletor do navegador) |
| Uma entre até 5 opções curtas (tipo de aula, desempenho) | `ChoiceGroup` (rádios em pílula, setas do teclado)                   | Botões soltos com estado próprio                        |
| Uma entre muitas opções (escolher o aluno)               | `SelectInput`                                                        | `<select>` direto                                       |
| Sim/não (precisa de NF, NF emitida, lição feita)         | `Checkbox`                                                           | Interruptor próprio                                     |
| Quantidade inteira (dia do mês, meses de contrato)       | `NumberStepper`                                                      | `input type="number"`                                   |
| Dinheiro (mensalidade, valor recebido)                   | `MoneyInput`                                                         | Campo numérico com centavos manuais                     |
| Quantidade decimal                                       | Texto com `inputMode="decimal"` (aceita vírgula)                     | `input type="number"`                                   |
| Telefone com DDD                                         | `PhoneInput` (formata enquanto digita; valide com `isCompletePhone`) | `TextInput` com números soltos                          |
| Texto curto, e-mail, link                                | `TextInput` (`type` text, email ou url)                              | `input` sem `Field`                                     |
| Texto longo (o que vimos, observações)                   | `TextArea`                                                           | `input` para anotações                                  |
| Busca em lista                                           | `SearchInput`                                                        |                                                         |

**Datas com calendário próprio (decisão de 08/12/2026, a pedido da
professora):** o `DateInput` não usa o seletor do navegador, que muda de visual
em cada aparelho. Ele tem o visual do sistema nos dois temas e aceita:

- digitação direta, com máscara (`15031995` vira `15/03/1995`);
- calendário pelo botão ao lado (ou Alt + seta para baixo no campo): setas mudam
  o dia, Page Up/Down o mês, Shift + Page Up/Down o ano, Home/End o início e o
  fim da semana, Enter escolhe e Esc fecha devolvendo o foco;
- escolha rápida de ano e mês pelo título (útil para aniversários);
- limites `min` e `max` (dias fora ficam desativados) e os atalhos Hoje e Limpar.

O `FormData` recebe a data ISO num campo oculto; a data incompleta vai como foi
digitada, para `readDate` recusar. No celular, o calendário abre centralizado.

`SelectInput` continua com a lista nativa do aparelho, mais rápida para listas
longas no celular. Mês sozinho (ex.: navegar no Financeiro) usa botões de mês
anterior e próximo, sem campo.

Se nenhum controle atender, **evolua o componente oficial** (nova prop) e
documente nesta tabela. Não crie um campo paralelo nem desative a regra.

### Seleção de arquivo

Restaurar backup usa `input type="file"` visualmente oculto dentro de um
`<label className="file-picker">`, com o rótulo no visual de `Button`
secundário ([BackupImport](../../src/modules/settings/BackupImport.tsx) e
[ContractImport](../../src/modules/students/contract/ContractImport.tsx)).
Resultados aparecem num `Notice` com `live`, dizendo o que foi feito e o que
falta.
