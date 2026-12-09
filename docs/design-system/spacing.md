# Espaçamento, medidas e raios

Escala de 4 px em [tokens.css](../../src/shared/styles/tokens.css).

| Token        | Valor | Uso de referência                                  |
| ------------ | ----- | -------------------------------------------------- |
| `--space-1`  | 4 px  | Rótulo e campo, ajustes finos                      |
| `--space-2`  | 8 px  | Ícone e texto, botões lado a lado                  |
| `--space-3`  | 12 px | Título do cartão e conteúdo, avisos                |
| `--space-4`  | 16 px | Campos de um formulário, margem lateral no celular |
| `--space-5`  | 20 px | Padding de cartão, intervalo entre cartões         |
| `--space-6`  | 24 px | Título da página e conteúdo, padding de diálogo    |
| `--space-8`  | 32 px | Margem lateral a partir de 640 px                  |
| `--space-10` | 40 px | Margem lateral no desktop                          |

## Controles

| Token                  | Valor   | Uso                                                  |
| ---------------------- | ------- | ---------------------------------------------------- |
| `--control-height`     | 44 px   | Altura mínima de botões, campos e itens de navegação |
| `--control-radius`     | 10 px   | Botões, campos, avisos                               |
| `--control-padding-x`  | 14 px   | Padding horizontal de campos                         |
| `--action-width`       | 160 px  | Largura fixa do `ActionButton`                       |
| `--radius-card`        | 16 px   | Cartões, indicadores e diálogos                      |
| `--radius-pill`        | 999 px  | Selos, opções em pílula                              |
| `--content-width`      | 1120 px | Largura máxima do conteúdo (e de `.page-narrow`)     |
| `--content-width-wide` | 1440 px | Largura máxima do conteúdo a partir de 1600 px       |
| `--nav-width`          | 248 px  | Navegação lateral (a partir de 1024 px)              |
| `--nav-height`         | 64 px   | Barra de navegação inferior (celular)                |
| `--topbar-height`      | 60 px   | Barra superior (celular e tablet)                    |

Regras:

- Use os tokens; não crie valores avulsos (ex.: 18 px) para um caso isolado.
- Intervalos entre elementos vêm do `gap` do contêiner (`.stack`, `.form`,
  `.card__actions`), não de margens em cada filho.
- Cartões lado a lado (`.grid-2`) têm a mesma altura na linha. Títulos de
  cartão que dividem a linha usam `.card__header` (altura mínima de 44 px, com
  ou sem ação ao lado), para que títulos e conteúdos fiquem alinhados.
- Ações equivalentes têm a mesma dimensão. Não imponha 160 px a filtros, abas ou
  links: são funções diferentes.
