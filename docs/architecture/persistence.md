# Persistência local

Os dados ficam só no aparelho, no IndexedDB do navegador. Não há servidor,
conta ou sincronização (decisão em [visão do produto](../product/overview.md)).

## Peças

| Arquivo                                                                   | Papel                                                                     |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [stateRepository.ts](../../src/shared/storage/stateRepository.ts)         | Contrato: `load`, `save`, `replace`, resultados possíveis e decodificação |
| [indexedDbRepository.ts](../../src/shared/storage/indexedDbRepository.ts) | Implementação transacional no IndexedDB                                   |
| [appState.ts](../../src/app/appState.ts)                                  | Formato atual (`AppData`), versão, validação e migrações                  |
| [useAppState.ts](../../src/app/useAppState.ts)                            | Único ponto de gravação usado pelas telas                                 |
| [backupFile.ts](../../src/modules/settings/backupFile.ts)                 | Arquivo de backup: criação, validação e download                          |
| [persistentStorage.ts](../../src/shared/storage/persistentStorage.ts)     | Pedido de armazenamento persistente ao navegador                          |

## Garantias

- **Gravação confirmada:** a tela só mostra uma alteração depois que o IndexedDB
  confirma. Falha de gravação mantém os dados anteriores e mostra aviso.
- **Sem sobrescrever outra aba:** cada registro tem `revision`. A gravação lê a
  revisão, compara e grava na mesma transação; se outra aba gravou antes, o
  resultado é `conflict` e nada muda.
- **Fila:** gravações da mesma aba são feitas uma de cada vez, cada uma a partir
  do último estado confirmado.
- **Dados protegidos:** registro ilegível ou de versão mais nova não é apagado
  nem sobrescrito. O app mostra o aviso e só permite restaurar um backup.
- **Indisponível é diferente de vazio:** se o navegador negar acesso, o app não
  monta um estado vazio no lugar dos dados.
- **Cópia antes de restaurar:** `replace` guarda o registro anterior (inclusive
  protegido) no store `copies`, na mesma transação. Ficam as 10 cópias mais
  recentes.

## Formato gravado

Banco `itsrayssa-system`, versão de esquema IndexedDB 1:

| Store    | Chave      | Conteúdo                               |
| -------- | ---------- | -------------------------------------- |
| `state`  | `current`  | `{ version, revision, savedAt, data }` |
| `copies` | automática | `{ copiedAt, record }`                 |

`data` segue `AppData`, validado por `isAppData` ao ler e antes de gravar:

| Campo            | Conteúdo                                                                                                                                                                           | Tipo e regras                                                                 |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `students`       | Alunos: contato, aniversário, contrato, mensalidade, NF, caderno, resposta de renovação, com ou sem contrato, mensalidade sem contrato                                             | `Student` em `modules/students/model.ts`                                      |
| `reports`        | Relatórios de aula (normal, reposição, cancelamento) e lições citadas                                                                                                              | `LessonReport`; aluno e lições do próprio aluno precisam existir              |
| `curriculum`     | Lições de cada aluno, por material                                                                                                                                                 | `CurriculumLesson`; o aluno precisa existir                                   |
| `payments`       | Mensalidades pagas (mês, data, valor, NF emitida)                                                                                                                                  | `PaymentRecord`; no máximo um por aluno e mês                                 |
| `vacations`      | Meses de férias (aluno não paga a mensalidade do mês)                                                                                                                              | `VacationMonth`; um por aluno e mês, nunca em mês pago                        |
| `schools`        | Escolas de inglês: nome, contato responsável, telefone, e-mail, CNPJ, endereço, início da parceria, valor combinado (0 quando varia), dia do pagamento, NF, observações e situação | `School` em `modules/schools/model.ts`                                        |
| `schoolPayments` | Valores recebidos das escolas (mês, data, valor, descrição, NF emitida)                                                                                                            | `SchoolPayment`; a escola precisa existir                                     |
| `timeOff`        | Férias da professora: períodos do primeiro ao último dia, com descrição; só marcam o calendário                                                                                    | `TimeOff` em `modules/billing/timeOff.ts`; início até o fim, sem sobreposição |
| `lastBackupAt`   | Momento do último backup exportado                                                                                                                                                 | ISO ou `null`                                                                 |

Mensalidades em aberto **não são gravadas**: são calculadas a partir do
contrato (só de alunos com contrato) (início, duração e dia do pagamento), dos pagamentos e dos meses de
férias registrados. Do mesmo modo, o pagamento previsto de cada escola sai do
valor combinado, do dia do pagamento e do início da parceria (só escola ativa
com valor maior que zero), comparado aos valores recebidos. Excluir um aluno apaga junto seus relatórios, pagamentos e
férias; excluir uma escola apaga junto os valores recebidos dela; excluir uma lição a
retira dos relatórios que a citavam e dos alunos.

## Mudanças de formato

| Versão | Publicada em | Mudança                                                                                                                                                                                                                               |
| ------ | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1      | 1.0.0        | Formato inicial                                                                                                                                                                                                                       |
| 2      | 1.1.0        | `vacations` (começa vazio na migração)                                                                                                                                                                                                |
| 3      | 1.1.0        | `Student.renewal` (começa `null`)                                                                                                                                                                                                     |
| 4      | 1.1.0        | `Student.hasContract` (começa `true`)                                                                                                                                                                                                 |
| 5      | 1.1.0        | `schools` e `schoolPayments` (começam vazios)                                                                                                                                                                                         |
| 6      | 1.1.0        | `Student.materials` (começa com os materiais das lições já feitas); substituído na versão 7                                                                                                                                           |
| 7      | 1.1.0        | `Student.lessonIds` (lições escolhidas, uma a uma; os materiais marcados viram suas lições)                                                                                                                                           |
| 8      | 1.1.0        | `School` ganha contato, CNPJ, endereço, início da parceria (o mês do primeiro recebimento), valor combinado (começa 0: sem previsto), dia do pagamento (10), observações e situação                                                   |
| 9      | 1.1.0        | `timeOff` (férias da professora; começa vazio)                                                                                                                                                                                        |
| 10     | (a publicar) | `Student.chargesMonthly` (começa `false`: nada muda) e `Student.billingStart` (sem contrato: o mês da atualização; com contrato: o início do contrato, sem uso)                                                                       |
| 11     | (a publicar) | `CurriculumLesson.studentId` (cada aluno tem as próprias lições; cada um recebe a cópia das que escolheu ou marcou em aulas, e as aulas passam a citar as cópias; lição de ninguém fica guardada com `null`); sai `Student.lessonIds` |

As migrações ficam em `MIGRATIONS` ([appState.ts](../../src/app/appState.ts)),
um passo por versão de origem, aplicados em sequência por `migrateAppData`.

- **Antes da primeira publicação** o formato pode mudar sem migração, porque não
  existem dados reais gravados.
- **Depois da primeira publicação**, toda mudança em `AppData`:
  1. aumenta `APP_STATE_VERSION`;
  2. implementa `migrate(versaoAnterior, dados)` em `appStateSchema`;
  3. ganha teste com um registro da versão anterior;
  4. continua aceitando backups antigos (o backup usa a mesma migração).

## Backup

Arquivo JSON `itsrayssa-backup-AAAA-MM-DD.json`:

```json
{
  "kind": "itsrayssa-system/backup",
  "version": 11,
  "exportedAt": "2026-12-08T15:00:00.000Z",
  "data": {
    "students": [],
    "reports": [],
    "curriculum": [],
    "payments": [],
    "vacations": [],
    "schools": [],
    "schoolPayments": [],
    "timeOff": [],
    "lastBackupAt": "2026-12-08T15:00:00.000Z"
  }
}
```

- Exportar grava primeiro `lastBackupAt` e depois baixa exatamente os dados
  gravados. Com alunos cadastrados, o Início lembra o backup após 7 dias.
- Restaurar valida o arquivo (tipo, versão, conteúdo), pede confirmação e usa
  `replace`. Arquivo inválido não altera nada.
- O arquivo contém dados pessoais. O `.gitignore` bloqueia `*backup*.json` para
  que um backup nunca seja versionado por engano.

## Armazenamento persistente

Configurações mostra se o navegador protege os dados contra limpeza automática
e oferece o pedido (`navigator.storage.persist()`). Instalar o app na tela
inicial costuma garantir a proteção. O backup continua necessário: perder ou
trocar o aparelho apaga os dados locais.

## Testes

`fake-indexeddb` substitui o IndexedDB nos testes (jsdom não o oferece). Cada
teste usa um banco com nome único. As suítes cobrem vazio, gravação, conflito
entre abas, dados inválidos, versão mais nova, migração, cópias e restauração.
Comportamento em navegadores reais (cota, modo privado, iOS) exige verificação
manual.
