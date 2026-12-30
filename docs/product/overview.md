# Visão do produto

## Objetivo

Dar à professora um lugar único para acompanhar alunos, aulas e mensalidades,
com o mínimo de digitação: registrar uma aula logo depois dela, pelo celular, e
abrir o sistema sabendo o que pede ação (pagamentos, aniversários, contratos).

## Decisões registradas

| Data       | Decisão                                                                                  | Motivo                                                                         |
| ---------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| 08/12/2026 | Dados só no aparelho (IndexedDB), sem servidor nem login                                 | Simplicidade e custo zero na primeira versão. Sincronização fica para o futuro |
| 08/12/2026 | Backup manual por arquivo, com lembrete no Início                                        | Reduz o risco de perda e permite trocar de aparelho                            |
| 08/12/2026 | Lições vêm de um catálogo cadastrado pela professora                                     | Permite saber quais lições cada aluno já fez                                   |
| 10/12/2026 | Lições individuais por aluno, sem catálogo comum nem aba Lições no menu                  | Pedido da professora                                                           |
| 08/12/2026 | Mensalidade controlada mês a mês (pago, pendente, NF emitida)                            | Pendências aparecem no Início                                                  |
| 08/12/2026 | Identidade visual própria e moderna, com temas claro e escuro e botão de troca           | Pedido da professora; uso diário em qualquer luz                               |
| 08/12/2026 | Cadastro também pode ser preenchido pelo PDF do contrato, mantendo o manual              | Pedido da professora; menos digitação                                          |
| 08/12/2026 | Datas usam calendário próprio com o visual do sistema (substitui o seletor do navegador) | Pedido da professora; mesmo visual em todos os aparelhos e nos dois temas      |
| 08/12/2026 | Telefone formatado enquanto digita: (11) 91234-5678                                      | Pedido da professora; evita números soltos                                     |
| 08/12/2026 | Escolha em listas longas (aluno) usa a lista nativa do aparelho                          | No celular, é a mais rápida e acessível                                        |
| 10/12/2026 | Paleta opcional Rayssa (cores da marca Inglês com Rayssa); a Padrão continua o padrão    | Pedido do responsável pelo projeto; aproximar o sistema da identidade da marca |
| 10/12/2026 | Kiwi, mascote que mostra as pendências (começa pelas NF a emitir); pode ser desligado    | Pedido do responsável pelo projeto; avisos mais amigáveis                      |
| 10/12/2026 | Enfeites de época (Natal, Carnaval, Páscoa, São João), discretos e desligáveis           | Pedido do responsável pelo projeto; sistema temático sem poluir                |
| 28/12/2026 | Botão de olho no Início e no Financeiro oculta os valores em dinheiro no sistema todo    | Pedido do responsável pelo projeto; mostrar o sistema sem revelar ganhos       |

## O que o sistema faz

| Área       | Funcionalidades                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Início     | Saudação, números do mês (com botão para ocultar os valores), mensalidades e pagamentos de escolas em aberto, aniversários nos próximos 30 dias, contratos para renovar (com a pergunta “Vai renovar?” e o lançamento da renovação), NF a emitir, últimas aulas e lembrete de backup                                                                                                                                                                                                                                                                                                                                 |
| Alunos     | Cadastro com ou sem contrato (sem contrato, gera mensalidade se a professora marcar), manual ou importado do contrato em PDF (nome, telefone, e-mail, aniversário, início e duração do contrato, dia do pagamento, mensalidade, NF, caderno online, observações), busca e filtro                                                                                                                                                                                                                                                                                                                                     |
| Ficha      | Resumo com atalhos de WhatsApp, ligação e e-mail; abas de aulas, lições do aluno e financeiro                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| Aulas      | Relatório com tipo (aula normal, reposição, cancelamento), o que vimos, lições do aluno, desempenho, português em aula, homework, tarefa, caderno e notas                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| Lições     | Na aba Lições da ficha, cada aluno tem as próprias lições por material (várias de uma vez, uma por linha), com edição, exclusão, progresso e a próxima lição sugerida. Não há mais aba Lições no menu                                                                                                                                                                                                                                                                                                                                                                                                                |
| Escolas    | Cadastro das escolas de inglês (nome, contato responsável, telefone, e-mail, CNPJ, endereço, valor combinado, dia do pagamento, início da parceria, NF, observações e situação), busca e filtro; ficha com atalhos de contato, situação de cada mês e valores recebidos                                                                                                                                                                                                                                                                                                                                              |
| Financeiro | Botão para ocultar os valores, gráfico do que entrou nos últimos 12 meses (alunos e escolas, com tabela), números do mês somando alunos e escolas, mensalidades do mês calculadas pelo contrato (em lista com busca, filtros e ordenação, ou em calendário de vencimentos, onde a professora também marca, edita e exclui as próprias férias), registro de pagamento ou de férias (mês sem cobrança), pagamento antecipado de meses futuros (na ficha do aluno), pagamentos das escolas no mês (previsto, a vencer, atrasado, recebido), atrasos de meses anteriores e notas fiscais a emitir (com contador no menu) |
| Ajustes    | Backup, restauração e proteção do armazenamento; tema claro ou escuro, paleta de cores (Padrão ou Rayssa) mostrar ou esconder o Kiwi (e se ele anima sempre ou segue o aparelho) e enfeites de época (liga ou desliga)                                                                                                                                                                                                                                                                                                                                                                                               |

### Interpretações a confirmar com a professora (hipóteses)

- “Tarefa de casa” é o que foi passado na aula; “homework” é se o aluno fez a
  tarefa da aula anterior (Fez, Fez em parte, Não fez, Não havia).
- Desempenho em 5 níveis (Precisa de atenção a Excelente) e português em aula em
  4 níveis (Nenhum a Muito).
- A mensalidade vence todo mês no dia informado, do mês de início até o mês do
  fim do contrato; aluno inativo não gera mensalidade nova.
- Aluno sem contrato gera mensalidade só se a professora marcar “Gera
  mensalidade” (pedido de 10/12/2026: há alunos sem contrato que pagam todo mês
  e outros que não). Com a opção marcada, a mensalidade vence todo mês no dia
  informado, do mês de início das mensalidades em diante, sem data de fim. Os
  alunos sem contrato já cadastrados continuam sem mensalidade até ela marcar;
  o início sugerido é o mês da atualização.
- Férias valem para um mês inteiro: a mensalidade daquele mês não é cobrada,
  não entra no previsto nem conta como atraso. Pagar o mês desfaz as férias.
- Pagamento antecipado (pedido de 30/12/2026): na aba Financeiro da ficha, a
  professora informa quantos meses o aluno pagou, a data e o valor total. Os
  meses são os próximos ainda não pagos, depois do mês atual, até o fim do
  contrato (sem contrato, até 12 meses à frente). O total é dividido igualmente
  e cada mês vira uma mensalidade paga, com a própria NF. Nos números e no
  gráfico, o valor conta no mês de referência, não no mês em que o dinheiro
  entrou. O mês atual continua no registro de pagamento comum.
- Renovar estende a duração do contrato atual (o início continua o mesmo,
  para não perder o histórico de mensalidades). A resposta “Vai renovar” ou
  “Não vai renovar” vale só para o contrato que está terminando; “Não vai
  renovar” não inativa o aluno sozinho: a professora confirma com “Marcar como
  inativo”.
- Aluno sem contrato (itens 5 e 9 do pedido de 09/12/2026, lidos como o
  mesmo pedido) é um aluno de aulas avulsas ou vindo de escola: aparece para
  registrar aulas e lições e gera mensalidade só com “Gera mensalidade”.
- Férias da professora (pedido de 10/12/2026): no calendário do Financeiro,
  ela marca um período, do primeiro ao último dia, em que não dá aula. Vale
  para todos os alunos e só marca o calendário: as mensalidades não mudam
  (confirmado em 10/12/2026). Períodos não se sobrepõem. As férias de um aluno
  continuam sendo por mês, no registro de pagamento.
- Escolas (confirmado em 09/12/2026): a aba Escolas cadastra cada escola
  com os dados dela, como a de alunos. Com valor combinado, a escola tem
  pagamento previsto todo mês, do início da parceria em diante, no dia
  informado; sem recebimento depois desse dia, aparece como atrasada. Sem
  valor combinado (o valor muda todo mês), não há previsto nem atraso: só os
  recebimentos registrados. Pode haver mais de um recebimento no mês; qualquer
  recebimento marca o mês como recebido. Escola inativa não gera pagamento
  previsto. Por enquanto, alunos não ficam ligados a uma escola.
- Lições individuais (pedido de 10/12/2026, que substitui o item 1 do pedido
  de 09/12/2026): a aba Lições saiu do menu. Cada aluno tem as próprias
  lições, cadastradas e editadas na aba Lições da ficha dele, e só elas
  aparecem no relatório de aula. Na atualização, cada aluno recebe uma cópia
  das lições que tinha escolhidas e das que já marcou em aulas, com o mesmo
  progresso; lições do antigo catálogo que não estavam com nenhum aluno ficam
  guardadas, sem aparecer (confirmado em 10/12/2026).
- Aula cancelada guarda só o motivo e não conta como aula dada nem como lição
  feita.

## Dados pessoais

O sistema guarda dados pessoais de alunos (nome, contato, e-mail, aniversário,
pagamentos) e o nome e o contato da pessoa responsável em cada escola. Compromissos desta base:

- Os dados ficam no aparelho e não são enviados a nenhum serviço.
- O arquivo de backup contém todos os dados e deve ser guardado em local privado.
- Testes, exemplos e capturas usam apenas dados fictícios.
- A importação de contrato lê o PDF só no aparelho e não guarda o arquivo.
  Reconhece apenas os campos do cadastro (nome, e-mail, telefone, aniversário,
  início, duração, dia do pagamento e mensalidade); CPF, RG e endereço nunca são
  lidos. Valores ambíguos ficam em branco para a professora preencher.
- Excluir um aluno apaga também seus relatórios e pagamentos (com confirmação).
- Pendência: exportar os dados de um aluno específico.

## Pendências e melhorias futuras

| Item                                                             | Situação                                                                                                               |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Sincronização entre aparelhos (nuvem com login)                  | Futuro, por decisão de 08/12/2026                                                                                      |
| Nome definitivo do sistema ("ItsRayssa System" é provisório)     | A confirmar                                                                                                            |
| Hospedagem da publicação                                         | GitHub Pages em repositório público, por decisão de 08/12/2026 (o código é público; os dados continuam só no aparelho) |
| PIN de acesso ao abrir o sistema                                 | Proposta                                                                                                               |
| Ajustar a importação de contrato ao modelo usado pela professora | Aguarda o modelo (em branco ou com dados fictícios)                                                                    |
| Ler contrato escaneado (imagem), com reconhecimento de texto     | Proposta                                                                                                               |
| Backup protegido por senha                                       | Proposta                                                                                                               |
