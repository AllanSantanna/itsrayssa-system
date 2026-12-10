# Cores

Fonte única: [tokens.css](../../src/shared/styles/tokens.css). Nenhum outro CSS
declara cor literal, e o JSX não usa cor em `style` (verificado por
`standards:check` e pelo ESLint). Contraste calculado pela fórmula da WCAG 2.2.

## Modos e paletas

A aparência tem dois eixos independentes, com os **mesmos nomes de token** em
todas as combinações. Componentes nunca testam o modo nem a paleta: usam só os
tokens.

- **Modo:** `:root` guarda o claro e `:root[data-theme='dark']` o escuro.
- **Paleta:** a Padrão (índigo) não usa atributo; a Rayssa fica em
  `:root[data-palette='rayssa']` e `:root[data-palette='rayssa'][data-theme='dark']`
  (ver [Paleta Rayssa](#paleta-rayssa)).

- O botão de tema (`ThemeToggle`) fica na barra superior (celular e tablet) e na
  lateral (desktop). A escolha fica no `localStorage` do aparelho
  (`itsrayssa-system:theme`); não é dado de aluno e não entra no backup.
- Sem escolha salva, o sistema segue o tema do aparelho e acompanha a troca.
- A paleta é escolhida em Configurações > Aparência (`PaletteChoice`) e fica no
  `localStorage` (`itsrayssa-system:palette`). Sem escolha salva, vale a Padrão.
- Um script em `index.html` aplica o modo e a paleta antes da primeira pintura
  (sem piscar).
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

| Token                   | Claro            | Escuro                   | Uso                                   | Contraste (claro / escuro) |
| ----------------------- | ---------------- | ------------------------ | ------------------------------------- | -------------------------- |
| `--color-primary`       | `#4f46e5`        | `#818cf8`                | `ActionButton`, item ativo, progresso | 6,3:1 / 6,5:1 com o texto  |
| `--color-primary-hover` | `#4338ca`        | `#a5b4fc`                | Hover da ação principal               |                            |
| `--color-primary-soft`  | `#eef0ff`        | `#232650`                | Fundo do item ativo e do aviso info   |                            |
| `--color-primary-text`  | `#4338ca`        | `#a5b4fc`                | Links e texto no tom primário         | 7,0:1 / 7,2:1 sobre o soft |
| `--color-on-primary`    | `#ffffff`        | `#0c0e14`                | Texto sobre a cor primária e de erro  |                            |
| `--color-focus`         | `#4f46e5`        | `#a5b4fc`                | Contorno de foco                      | 6,3:1 / 8,9:1              |
| `--color-hero-*`        | índigo → violeta | índigo → violeta escuros | Faixa de boas-vindas do Início        | Texto branco ≥ 5,7:1       |

## Logo

O logo ao lado do nome (`BrandMark`, em [Navigation.tsx](../../src/app/Navigation.tsx))
é o mesmo desenho de balões de chat do site itsrayssarocha. Na paleta Padrão
usa as cores exatas do site; na Rayssa, roxo e verde-água. É decorativo
(`aria-hidden`): o nome ao lado identifica a marca.

| Token                           | Padrão claro | Padrão escuro | Rayssa claro | Rayssa escuro | Uso                            |
| ------------------------------- | ------------ | ------------- | ------------ | ------------- | ------------------------------ |
| `--color-logo-primary`          | `#a65049`    | `#994d45`     | `#542464`    | `#8a4ca3`     | Balão da frente                |
| `--color-logo-secondary`        | `#e7ebe2`    | `#30392d`     | `#ace4dc`    | `#1e4a45`     | Balão de trás                  |
| `--color-logo-secondary-stroke` | `#6c715f`    | `#becbad`     | `#4f8f86`    | `#7cc9bd`     | Contorno do balão de trás      |
| `--color-logo-lines`            | `#fffdfa`    | `#fffdfa`     | `#fcf4e4`    | `#fcf4e4`     | Linhas sobre o balão da frente |

O contorno do balão de trás fica acima de 3:1 com a superfície e as linhas
acima de 3:1 com o balão da frente nas quatro combinações. Exceção registrada:
o balão da frente da Padrão escura fica em 2,95:1 com a superfície, igual ao
site; como o logo é decorativo e a forma também é dada pelas linhas, a cor foi
mantida.

## Kiwi, o mascote

Cores do desenho do Kiwi, iguais nas duas paletas (o capelo roxo combina com
as duas); o modo escuro clareia corpo, pernas, bico, capelo e pingente para não
sumirem no fundo. O Kiwi é decorativo; o botão tem nome acessível.

| Token                    | Claro     | Escuro    | Uso                    |
| ------------------------ | --------- | --------- | ---------------------- |
| `--color-kiwi-body`      | `#9b6b43` | `#a8764b` | Corpo                  |
| `--color-kiwi-outline`   | `#5b3a22` | `#3a2414` | Contorno do corpo      |
| `--color-kiwi-feather`   | `#7a5233` | `#7a5233` | Penas                  |
| `--color-kiwi-legs`      | `#c58b5c` | `#d29a6a` | Pernas                 |
| `--color-kiwi-beak`      | `#d9b48a` | `#e3c29b` | Bico                   |
| `--color-kiwi-eye`       | `#2a1a10` | `#2a1a10` | Olho                   |
| `--color-kiwi-eye-shine` | `#ffffff` | `#ffffff` | Brilho do olho aberto  |
| `--color-kiwi-cheek`     | `#f4a7b9` | `#f4a7b9` | Bochecha               |
| `--color-kiwi-cap`       | `#4a2a66` | `#6a3f8f` | Capelo                 |
| `--color-kiwi-cap-shade` | `#2a1638` | `#2a1638` | Base e borda do capelo |
| `--color-kiwi-tassel`    | `#e0a820` | `#f0bd3a` | Pingente do capelo     |

## Enfeites de época

Tokens `--color-season-*` em [tokens.css](../../src/shared/styles/tokens.css),
iguais nas duas paletas e nos dois modos: vermelho, dourado, verde, azul,
magenta, verde-água, roxo, tons pastel da Páscoa (rosa, menta, lilás, amarelo),
branco, palha, laranja, madeira, soquete das lâmpadas e o fundo dos olhos da
máscara. Os enfeites só decoram: formas claras levam contorno
`--color-border-strong` e o fio usa o mesmo token, sem depender do contraste de
cada cor. Usam as classes `season-fill-*` de `index.css`, nunca cor literal.

O balão de HQ de pendência e o balão de avisos usam tokens existentes: fundo
`--color-surface`, contorno `--color-foreground` e exclamação `--color-error`.

O corpo fica acima de 3:1 com a superfície e com a superfície neutra nas quatro
combinações de paleta e modo
([tokens.test.ts](../../src/shared/styles/tokens.test.ts) verifica).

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

## Paleta Rayssa

Baseada nas cores da marca Inglês com Rayssa, na proporção 60/30/10 para não
poluir a tela: superfícies neutras (creme e branco), roxo da marca na ação
principal e verde-água com rosa só no cartão de boas-vindas e no logo. A
paleta redefine apenas superfícies, texto, ação, foco, destaque de boas-vindas
e gráficos. **Estados (sucesso, alerta, erro e destaque) vêm da Padrão**, porque
têm significado próprio e não se misturam com a marca.

| Token                   | Claro      | Escuro     | Contraste (claro / escuro)            |
| ----------------------- | ---------- | ---------- | ------------------------------------- |
| `--color-background`    | `#fbf7f1`  | `#120d16`  |                                       |
| `--color-surface`       | `#ffffff`  | `#1b1420`  |                                       |
| `--color-surface-muted` | `#f5eef7`  | `#261d2c`  |                                       |
| `--color-border`        | `#ebe2ec`  | `#30263a`  | Decorativa                            |
| `--color-border-strong` | `#8f7f96`  | `#7f6f88`  | 3,7:1 / 3,9:1 com a superfície        |
| `--color-foreground`    | `#21122a`  | `#f4eef6`  | 16,6:1 / 16,8:1 com o fundo           |
| `--color-muted`         | `#66566d`  | `#b6a8bd`  | 5,9:1 / 7,2:1 (pior caso)             |
| `--color-primary`       | `#542464`  | `#c9a3d9`  | 11,6:1 / 8,9:1 com o texto            |
| `--color-primary-hover` | `#431b50`  | `#dcc1e7`  |                                       |
| `--color-primary-soft`  | `#f4eaf7`  | `#33213d`  |                                       |
| `--color-primary-text`  | `#542464`  | `#dcc1e7`  | 9,9:1 / 9,0:1 sobre o soft            |
| `--color-on-primary`    | `#ffffff`  | `#120d16`  | 5,9:1 / 6,9:1 sobre a cor de erro     |
| `--color-focus`         | `#542464`  | `#dcc1e7`  | 10,9:1 / 11,7:1 com o fundo           |
| `--color-hero-start`    | `#ace4dc`  | `#1e4a45`  | Texto de boas-vindas: 8,2:1 / 9,1:1   |
| `--color-hero-end`      | `#fcdcdc`  | `#4a2152`  | Texto de boas-vindas: 9,0:1 / 11,8:1  |
| `--color-on-hero`       | `#542464`  | `#fcf4e4`  | Roxo sobre pastel; creme sobre escuro |
| `--color-chart-*`       | ver abaixo | ver abaixo | ≥ 3:1 com a superfície                |

Séries de gráfico na paleta Rayssa, validadas com o mesmo verificador das
séries da Padrão (todas as verificações aprovadas nos dois modos):

| Token                    | Claro     | Escuro    | Contraste com a superfície (claro / escuro) |
| ------------------------ | --------- | --------- | ------------------------------------------- |
| `--color-chart-students` | `#86449e` | `#9457b0` | 6,3:1 / 3,6:1                               |
| `--color-chart-schools`  | `#0f8c7c` | `#3db3a1` | 4,1:1 / 7,0:1                               |

O roxo `#542464` da marca é escuro demais para série de gráfico, e o caramelo
da marca (`#cc8c74`, 2,8:1 sobre branco) não atinge o mínimo de 3:1; nenhum dos
dois entra nas séries. O azul-marinho da marca não foi usado.

[tokens.test.ts](../../src/shared/styles/tokens.test.ts) verifica, nas quatro
combinações de paleta e modo, os pares de contraste desta página e que o bloco
escuro da Rayssa declara os mesmos tokens do claro (senão um token claro
vazaria para o modo escuro).

## Nova cor

Crie o token **nos dois modos**, com finalidade clara; registre aqui o uso e o
contraste nos dois. Se a cor for de marca ou superfície, defina-a também nos
dois blocos da paleta Rayssa. Não reutilize um token de outra função só porque
o valor é parecido.
