# Cores

Fonte única: [tokens.css](../../src/shared/styles/tokens.css). Nenhum outro CSS
declara cor literal, e o JSX não usa cor em `style` (verificado por
`standards:check` e pelo ESLint). Contraste calculado pela fórmula da WCAG 2.2.

## Temas claro e escuro

`:root` guarda o tema claro e `:root[data-theme='dark']` o escuro, com os
**mesmos nomes de token**. Componentes nunca testam o tema: usam só os tokens.

- O botão de tema (`ThemeToggle`) fica na barra superior (celular e tablet) e na
  lateral (desktop). A escolha fica no `localStorage` do aparelho
  (`itsrayssa-system:theme`); não é dado de aluno e não entra no backup.
- Sem escolha salva, o sistema segue o tema do aparelho e acompanha a troca.
- Um script em `index.html` aplica o tema antes da primeira pintura (sem piscar).
- A cor da barra do navegador (`meta theme-color`) acompanha `--color-surface`.

## Superfícies e texto

| Token                   | Claro     | Escuro    | Uso                                  | Contraste (claro / escuro) |
| ----------------------- | --------- | --------- | ------------------------------------ | -------------------------- |
| `--color-background`    | `#f5f6fa` | `#0c0e14` | Fundo da página                      |                            |
| `--color-surface`       | `#ffffff` | `#151823` | Cartões, campos, navegação           |                            |
| `--color-surface-muted` | `#eef0f6` | `#1d2130` | Hover, fundos neutros                |                            |
| `--color-border`        | `#e4e7ef` | `#262b3b` | Bordas decorativas de cartões        | Decorativa                 |
| `--color-border-strong` | `#8b90a0` | `#6b7186` | Borda de campos e botões secundários | 3,2:1 / 3,7:1 (mín. 3:1)   |
| `--color-foreground`    | `#111827` | `#eef0f6` | Texto principal                      | 17,7:1 / 15,5:1            |
| `--color-muted`         | `#5b6173` | `#a2a8ba` | Texto secundário, dicas              | 5,7:1 / 7,5:1 (pior caso)  |

## Ação e foco

| Token                   | Claro            | Escuro                   | Uso                                    | Contraste (claro / escuro) |
| ----------------------- | ---------------- | ------------------------ | -------------------------------------- | -------------------------- |
| `--color-primary`       | `#4f46e5`        | `#818cf8`                | `ActionButton`, item ativo, progresso  | 6,3:1 / 6,5:1 com o texto  |
| `--color-primary-hover` | `#4338ca`        | `#a5b4fc`                | Hover da ação principal                |                            |
| `--color-primary-soft`  | `#eef0ff`        | `#232650`                | Fundo do item ativo e do aviso info    |                            |
| `--color-primary-text`  | `#4338ca`        | `#a5b4fc`                | Links e texto no tom primário          | 7,0:1 / 7,2:1 sobre o soft |
| `--color-on-primary`    | `#ffffff`        | `#0c0e14`                | Texto sobre a cor primária e de erro   |                            |
| `--color-focus`         | `#4f46e5`        | `#a5b4fc`                | Contorno de foco                       | 6,3:1 / 8,9:1              |
| `--color-hero-*`        | índigo → violeta | índigo → violeta escuros | Faixa de boas-vindas do Início e marca | Texto branco ≥ 5,7:1       |

## Estados

Sempre acompanhados de ícone e texto (`Badge`, `Notice`). O tom `-soft` é o
fundo; o contraste abaixo é do texto sobre esse fundo.

| Token             | Claro     | Escuro    | Uso                                   | Contraste (claro / escuro) |
| ----------------- | --------- | --------- | ------------------------------------- | -------------------------- |
| `--color-success` | `#047857` | `#4ade80` | Pago, ativo, lição feita              | 4,9:1 / 8,9:1              |
| `--color-warning` | `#9a5a06` | `#fbbf24` | A vencer, contrato terminando, backup | 5,0:1 / 9,3:1              |
| `--color-error`   | `#c0262d` | `#f87171` | Atrasado, erro, ação destrutiva       | 5,2:1 / 6,0:1              |
| `--color-accent`  | `#be185d` | `#f472b6` | Reposição, aniversário de hoje, NF    | 5,2:1 / 6,2:1              |

## Gráficos

Séries de gráfico (ex.: ganhos por mês). Validadas com o verificador de
paletas da habilidade de visualização de dados (faixa de luminosidade, croma,
separação para daltonismo, separação normal e contraste mínimo de 3:1 com a
superfície), nos dois temas. A cor nunca é o único sinal: o gráfico tem
legenda, texto para leitores de tela e tabela.

| Token                    | Claro     | Escuro    | Uso                       | Contraste com a superfície (claro / escuro) |
| ------------------------ | --------- | --------- | ------------------------- | ------------------------------------------- |
| `--color-chart-students` | `#4f46e5` | `#818cf8` | Série “Alunos”            | 6,3:1 / ≥ 3:1                               |
| `--color-chart-schools`  | `#be185d` | `#ec4899` | Série “Escolas de inglês” | ≥ 3:1 / ≥ 3:1                               |

`--color-backdrop` e `--color-shadow` são transparências para fundo de modal e
sombra.

## Nova cor

Crie o token **nos dois temas**, com finalidade clara; registre aqui o uso e o
contraste nos dois. Não reutilize um token de outra função só porque o valor é
parecido.
