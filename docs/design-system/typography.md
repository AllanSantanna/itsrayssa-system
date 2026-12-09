# Tipografia

Fonte **Inter** (variável), servida pelo próprio app (`@fontsource-variable/inter`):
nenhuma requisição a serviços externos, e funciona sem conexão. Se não carregar,
o sistema usa a fonte do aparelho (`--font-sans`).

| Token        | Tamanho | Uso                                                  |
| ------------ | ------- | ---------------------------------------------------- |
| `--text-2xl` | 28 px   | Título da página (h1)                                |
| `--text-xl`  | 22 px   | Números dos indicadores (`StatCard`)                 |
| `--text-lg`  | 18 px   | Título de cartão (h2), título de diálogo             |
| `--text-md`  | 16 px   | Texto base e **todos os campos** (evita zoom no iOS) |
| `--text-sm`  | 14 px   | Botões, rótulos, avisos, texto de apoio              |
| `--text-xs`  | 12 px   | Dicas, selos, metadados, rótulos da barra inferior   |

Pesos: `--weight-regular` (400), `--weight-medium` (500, rótulos),
`--weight-semibold` (600, títulos de cartão e botões) e `--weight-bold` (700, h1
e números). Títulos usam `--tracking-tight`. Entrelinha: `--leading-tight`
(1,25) em títulos e `--leading-normal` (1,5) no texto.

Regras:

- Nenhum texto abaixo de 12 px.
- Hierarquia h1 > h2 > h3 sem pular níveis; uma h1 por tela (`PageHeader`, ou o
  título da faixa do Início e da ficha do aluno, com o mesmo `id`).
- Não reduza o tamanho para fazer um texto caber: ajuste o layout e deixe quebrar.
- Valores em dinheiro e números usam `font-variant-numeric: tabular-nums`.
