# Convenções de implementação

- Componentes e páginas: PascalCase, arquivos `.tsx`, exports nomeados.
- Hooks: `use` + nome em camelCase, arquivo `.ts` quando não houver JSX.
- Funções e variáveis em camelCase; tipos em PascalCase; constantes de contrato
  (`APP_STATE_VERSION`) em SCREAMING_SNAKE_CASE.
- Um `.tsx` não mistura componentes com utilitários exportados (React Refresh,
  verificado pelo ESLint). Utilitários vão para `.ts`.
- `import type` para tipos. Proibidos `any`, `@ts-ignore` e casts para contornar
  validação de dados externos (arquivos, storage).
- Tipos de domínio ficam no módulo. Funções de domínio são puras: recebem o
  estado, validam e retornam um estado novo.
- A ausência de um campo não equivale a vazio: valide e trate cada caso
  (`exactOptionalPropertyTypes`).
- Estado temporário de formulário ou filtro fica local no componente; o que
  precisa persistir vai para `AppData`.
- Datas civis em ISO (`AAAA-MM-DD`) com [civilDate.ts](../../src/shared/dates/civilDate.ts);
  nunca converta para UTC sem necessidade. Dinheiro sempre em centavos inteiros
  com [money.ts](../../src/shared/money/money.ts).
- Interface em português do Brasil; identificadores de código em inglês.
- Testes `*.test.ts(x)` ao lado do código. Cubra comportamento, dados e
  regressões; evite testes que só repetem JSX ou classes CSS. Use apenas dados
  fictícios.
- CSS: valores visuais vêm de `tokens.css`. Classes com contexto claro (`.field`,
  `.card`), sem seletores globais para resolver um único caso.
- Não adicione dependência sem necessidade concreta; registre o motivo na
  [arquitetura](README.md).
