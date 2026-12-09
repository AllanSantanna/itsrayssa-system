# Responsividade

Largura mínima de 320 px. Breakpoints: 640 px e 1024 px (não crie outros sem
registrar aqui).

| Contexto                           | Abaixo de 640 px                                  | 640 a 1023 px  | A partir de 1024 px                   |
| ---------------------------------- | ------------------------------------------------- | -------------- | ------------------------------------- |
| Navegação                          | Barra inferior fixa, com `safe-area-inset-bottom` | Barra inferior | Lateral de 232 px com a marca no topo |
| Margem lateral do conteúdo         | 16 px                                             | 32 px          | 40 px                                 |
| Espaço inferior do conteúdo        | Altura da barra + 32 px                           | Igual          | 40 px                                 |
| Grade de formulário (`.form-grid`) | 1 coluna                                          | 2 colunas      | 2 colunas                             |
| Largura máxima do conteúdo         |                                                   |                | 1120 px                               |

Regras:

- Conteúdo com `min-width: 0`, grades `minmax(0, 1fr)` e quebra de texto: nada
  rola na horizontal.
- `ActionButton` mantém 160 px com `max-width: 100%`.
- Campos com 16 px de texto para o iOS não dar zoom ao focar.
- Revise em 320, 390, 768, 1024 e 1280 px, com texto longo e zoom de 200%.
  Os testes jsdom não medem layout: a revisão visual é manual e deve ser
  relatada.
