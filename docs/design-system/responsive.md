# Responsividade

Largura mínima de 320 px e nenhum limite superior: o layout vale do celular
pequeno ao monitor 4K. Breakpoints de layout: 640, 1024 e 1600 px; grades de
cartões também mudam em 768, 1280 e 1800 px (não crie outros sem registrar aqui).

| Contexto                           | Abaixo de 640 px                                  | 640 a 1023 px        | 1024 a 1599 px                        | A partir de 1600 px      |
| ---------------------------------- | ------------------------------------------------- | -------------------- | ------------------------------------- | ------------------------ |
| Navegação                          | Barra inferior fixa, com `safe-area-inset-bottom` | Barra inferior       | Lateral de 248 px com a marca no topo | Igual                    |
| Margem lateral do conteúdo         | 16 px                                             | 32 px                | 40 px                                 | 40 px                    |
| Espaço inferior do conteúdo        | Altura da barra + 32 px                           | Igual                | 40 px                                 | 40 px                    |
| Largura máxima do conteúdo         | Toda a tela                                       | Toda a tela          | 1120 px, centralizado                 | 1440 px, centralizado    |
| Telas `.page-narrow`               | Toda a tela                                       | Toda a tela          | 1120 px, centralizado                 | 1120 px, centralizado    |
| Grade de formulário (`.form-grid`) | 1 coluna                                          | 2 colunas            | 2 colunas                             | 2 colunas                |
| Lista de alunos (`.card-grid`)     | 1 coluna                                          | 2 a partir de 768 px | 2; 3 a partir de 1280 px              | 3; 4 a partir de 1800 px |

Telas de formulário e de leitura contínua (cadastro de aluno, relatório de aula
e Configurações) envolvem o conteúdo em `.page-narrow`: em monitores grandes os
campos e as linhas de texto não esticam além de 1120 px. As demais telas
(Início, listas, ficha do aluno, Financeiro) crescem até 1440 px.

Regras:

- Conteúdo com `min-width: 0`, grades `minmax(0, 1fr)` e quebra de texto: nada
  rola na horizontal.
- `ActionButton` mantém 160 px com `max-width: 100%`.
- Campos com 16 px de texto para o iOS não dar zoom ao focar.
- Revise em 320, 390, 768, 1024, 1280, 1920 e 2560 px e com o celular
  deitado (844 × 390), com texto longo e zoom de 200%.
  Os testes jsdom não medem layout: a revisão visual é manual e deve ser
  relatada.
