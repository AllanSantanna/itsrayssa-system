import { useState, type ChangeEvent } from 'react';
import { Icon } from '../../../shared/components/Icon';
import { Notice } from '../../../shared/components/Notice';
import {
  CONTRACT_FIELDS,
  parseContract,
  type ContractDraft,
} from './parseContract';
import { readPdfText } from './pdfText';

type Status =
  | { kind: 'idle' }
  | { kind: 'reading' }
  | { kind: 'done'; found: string[]; missing: string[] }
  | { kind: 'empty' }
  | { kind: 'error'; text: string };

const list = (items: string[]) =>
  items.length <= 1
    ? (items[0] ?? '')
    : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`;

/**
 * Opção de preencher o cadastro a partir do PDF do contrato. O arquivo é
 * lido só neste aparelho e não fica guardado; o formulário continua
 * editável e nada é salvo sem a professora conferir.
 */
export function ContractImport({
  onImport,
  readText = readPdfText,
}: {
  onImport: (draft: ContractDraft) => void;
  /** Os testes injetam um leitor sem pdf.js. */
  readText?: (file: File) => Promise<string>;
}) {
  const [status, setStatus] = useState<Status>({ kind: 'idle' });

  async function choose(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = ''; // Permite escolher o mesmo arquivo de novo.
    if (!file) return;
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      setStatus({ kind: 'error', text: 'Escolha um arquivo PDF.' });
      return;
    }
    setStatus({ kind: 'reading' });
    let draft: ContractDraft;
    try {
      draft = parseContract(await readText(file));
    } catch {
      setStatus({
        kind: 'error',
        text: 'Não foi possível ler este PDF. Ele pode estar protegido por senha ou danificado. Preencha o cadastro manualmente.',
      });
      return;
    }
    const found = CONTRACT_FIELDS.filter(({ key }) => draft[key] !== undefined);
    if (found.length === 0) {
      setStatus({ kind: 'empty' });
      return;
    }
    onImport(draft);
    setStatus({
      kind: 'done',
      found: found.map((field) => field.label),
      missing: CONTRACT_FIELDS.filter(
        ({ key }) => draft[key] === undefined,
      ).map((field) => field.label),
    });
  }

  return (
    <section className="card" aria-labelledby="contract-import">
      <div className="card__header">
        <div>
          <h2 id="contract-import">Importar contrato (opcional)</h2>
          <p className="text-muted">
            Escolha o PDF do contrato para preencher o cadastro abaixo. O
            arquivo é lido só neste aparelho e não fica guardado.
          </p>
        </div>
        <label className="file-picker">
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={status.kind === 'reading'}
            onChange={(event) => void choose(event)}
          />
          <span className="button button--secondary">
            <Icon name="file" size={18} />
            {status.kind === 'reading'
              ? 'Lendo contrato…'
              : 'Importar contrato (PDF)'}
          </span>
        </label>
      </div>
      {status.kind === 'done' && (
        <Notice tone="success" live>
          <span>
            Preenchido a partir do contrato: {list(status.found)}. Confira tudo
            antes de salvar.
          </span>
          {status.missing.length > 0 && (
            <span>Não encontrado, preencha à mão: {list(status.missing)}.</span>
          )}
        </Notice>
      )}
      {status.kind === 'empty' && (
        <Notice tone="warning" live>
          Não encontramos dados do aluno neste PDF. Se for um contrato escaneado
          (imagem), preencha o cadastro manualmente.
        </Notice>
      )}
      {status.kind === 'error' && (
        <Notice tone="error" live>
          {status.text}
        </Notice>
      )}
    </section>
  );
}
