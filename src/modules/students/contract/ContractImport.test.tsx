import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { App } from '../../../app/App';
import { appStateSchema } from '../../../app/appState';
import { formatCents } from '../../../shared/money/money';
import { createIndexedDbRepository } from '../../../shared/storage/indexedDbRepository';

const reader = vi.hoisted(() => ({
  text: '',
  fail: false,
}));
vi.mock('./pdfText', () => ({
  readPdfText: async () => {
    if (reader.fail) throw new Error('PDF protegido');
    return reader.text;
  },
}));

async function openNewStudent() {
  window.history.replaceState(null, '', '/alunos/novo');
  render(
    <App
      repository={createIndexedDbRepository(
        `contrato-${Math.random()}`,
        appStateSchema,
      )}
    />,
  );
  await screen.findByRole('heading', { level: 1, name: 'Novo aluno' });
}

function choosePdf(name = 'contrato.pdf') {
  const input = document.querySelector<HTMLInputElement>(
    'input[type="file"][accept*="pdf"]',
  )!;
  fireEvent.change(input, {
    target: { files: [new File(['%PDF'], name, { type: 'application/pdf' })] },
  });
}

describe('importar contrato', () => {
  it('preenche o cadastro para conferência e lista o que faltou', async () => {
    reader.fail = false;
    reader.text =
      'CONTRATANTE: Pedro Exemplo, e-mail pedro@exemplo.test, telefone (31)98765-4321. Mensalidade de R$ 380,00 até o dia 12 de cada mês, pelo prazo de 4 meses.';
    await openNewStudent();
    choosePdf();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Preenchido a partir do contrato: nome, e-mail, telefone, duração, dia do pagamento e mensalidade.',
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Não encontrado, preencha à mão: aniversário e início do contrato.',
    );
    expect(screen.getByLabelText('Nome do aluno')).toHaveValue('Pedro Exemplo');
    expect(screen.getByLabelText('E-mail')).toHaveValue('pedro@exemplo.test');
    expect(screen.getByLabelText('Telefone ou WhatsApp')).toHaveValue(
      '(31) 98765-4321',
    );
    expect(screen.getByLabelText('Duração do contrato (meses)')).toHaveValue(
      '4',
    );
    expect(screen.getByLabelText('Dia do pagamento')).toHaveValue('12');
    expect(screen.getByLabelText('Valor da mensalidade')).toHaveValue(
      formatCents(38000),
    );
  });

  it('avisa quando o PDF não tem texto (escaneado)', async () => {
    reader.fail = false;
    reader.text = '';
    await openNewStudent();
    choosePdf();
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Não encontramos dados do aluno neste PDF',
    );
    expect(screen.getByLabelText('Nome do aluno')).toHaveValue('');
  });

  it('recusa arquivo que não é PDF e trata falha de leitura', async () => {
    reader.fail = true;
    await openNewStudent();
    const input = document.querySelector<HTMLInputElement>(
      'input[type="file"][accept*="pdf"]',
    )!;
    fireEvent.change(input, {
      target: { files: [new File(['x'], 'foto.png', { type: 'image/png' })] },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Escolha um arquivo PDF.',
    );
    choosePdf();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível ler este PDF',
    );
  });

  it('não aparece na edição de um aluno', async () => {
    window.history.replaceState(null, '', '/alunos/sumiu/editar');
    render(
      <App
        repository={createIndexedDbRepository(
          `contrato-${Math.random()}`,
          appStateSchema,
        )}
      />,
    );
    await screen.findByRole('heading', { level: 1 });
    expect(
      screen.queryByRole('heading', { name: /Importar contrato/ }),
    ).not.toBeInTheDocument();
  });
});
