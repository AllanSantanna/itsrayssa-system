import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBackupFile } from '../modules/settings/backupFile';
import { createIndexedDbRepository } from '../shared/storage/indexedDbRepository';
import type { StateRepository } from '../shared/storage/stateRepository';
import {
  addDays,
  addMonths,
  addMonthsToMonth,
  monthOf,
  todayIso,
} from '../shared/dates/civilDate';
import { formatCents } from '../shared/money/money';
import { AMOUNTS_STORAGE_KEY } from '../shared/money/amountVisibility';
import { makeSchool, makeStudent } from '../test/fixtures';
import { setMascotVisible } from './mascot/mascotPreference';
import { App } from './App';
import { appStateSchema, createInitialData, type AppData } from './appState';

let counter = 0;
function freshRepository() {
  return createIndexedDbRepository(
    `app-teste-${++counter}-${Math.random()}`,
    appStateSchema,
  );
}

async function seeded(data: Partial<AppData>) {
  const repository = freshRepository();
  await repository.save({ ...createInitialData(), ...data }, 0);
  return repository;
}

async function renderApp(repository: StateRepository<AppData>, path = '/') {
  window.history.replaceState(null, '', path);
  render(<App repository={repository} />);
  await screen.findByRole('heading', { level: 1 });
  // A tela aparece quando os dados chegam, mas os efeitos dessa renderização
  // (como a escuta das preferências) podem ainda não ter rodado sob carga.
  // Espera uma volta do relógio para eles rodarem antes de o teste interagir.
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

/** As duas navegações (lateral e inferior) existem no DOM; o CSS mostra uma. */
const mainNav = () =>
  screen.getAllByRole('navigation', { name: 'Principal' })[0]!;

const greeting = /^(Bom dia|Boa tarde|Boa noite)!$/;

let downloads: string[] = [];
beforeEach(() => {
  downloads = [];
  // Mantém o URL real (validação de links) e simula só o download.
  class TestURL extends URL {
    static override createObjectURL = () => 'blob:teste';
    static override revokeObjectURL = () => {};
  }
  vi.stubGlobal('URL', TestURL);
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    downloads.push(this.download);
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
  delete document.documentElement.dataset.palette;
});

describe('ocultar valores', () => {
  const data = () => {
    const month = monthOf(todayIso());
    return {
      students: [
        makeStudent({ contractStart: `${month}-01`, monthlyFeeCents: 45678 }),
      ],
      schools: [makeSchool({ startDate: `${month}-01`, monthlyFeeCents: 0 })],
      schoolPayments: [
        {
          id: 'recebimento-1',
          schoolId: makeSchool().id,
          month,
          receivedOn: todayIso(),
          amountCents: 98765,
          description: '',
          invoiceIssued: false,
        },
      ],
    };
  };
  /** Todo o conteúdo, inclusive nomes acessíveis e tabelas recolhidas. */
  const content = () => screen.getByRole('main').innerHTML;
  const amount = /R\$(\s|&nbsp;)*\d/;

  it('oculta no Início, lembra a escolha e mostra de novo', async () => {
    await renderApp(await seeded(data()));
    expect(content()).toMatch(amount);
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar valores' }));
    expect(content()).not.toMatch(amount);
    expect(content()).toContain('R$ ••••');
    expect(localStorage.getItem(AMOUNTS_STORAGE_KEY)).toBe('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar valores' }));
    expect(content()).toMatch(amount);
  });

  it.each([
    '/financeiro',
    '/alunos/aluno-1',
    '/alunos/aluno-1/financeiro',
    `/escolas/${makeSchool().id}`,
  ])('com a escolha salva, %s abre sem nenhum valor', async (path) => {
    const repository = await seeded(data());
    localStorage.setItem(AMOUNTS_STORAGE_KEY, 'hidden');
    await renderApp(repository, path);
    expect(content()).not.toMatch(amount);
    expect(content()).toContain('R$ ••••');
  });

  it('oculta pelo Financeiro, inclusive no gráfico', async () => {
    await renderApp(await seeded(data()), '/financeiro');
    expect(content()).toMatch(amount);
    fireEvent.click(screen.getByRole('button', { name: 'Ocultar valores' }));
    expect(content()).not.toMatch(amount);
    const bars = within(
      screen.getByRole('list', { name: 'Ganhos por mês' }),
    ).getAllByRole('button', { name: /valores ocultos$/ });
    expect(bars).toHaveLength(12);
    fireEvent.focus(bars.at(-1)!);
    expect(content()).not.toMatch(amount);
  });
});

describe('navegação', () => {
  it('abre no Início e navega por URL, com foco no título', async () => {
    await renderApp(freshRepository());
    expect(
      screen.getByRole('heading', { level: 1, name: greeting }),
    ).toBeInTheDocument();
    fireEvent.click(
      within(mainNav()).getByRole('link', { name: 'Configurações' }),
    );
    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Configurações',
    });
    expect(title).toHaveFocus();
    expect(window.location.pathname).toBe('/configuracoes');
    // O título da aba muda num efeito, que pode rodar depois da tela.
    await waitFor(() =>
      expect(document.title).toBe('Configurações · ItsRayssa System'),
    );
    expect(
      within(mainNav()).getByRole('link', { name: 'Configurações' }),
    ).toHaveAttribute('aria-current', 'page');

    act(() => {
      window.history.back();
    });
    await screen.findByRole('heading', { level: 1, name: greeting });
  });

  it('aceita acesso direto à ficha do aluno', async () => {
    await renderApp(
      await seeded({ students: [makeStudent()] }),
      '/alunos/aluno-1/licoes',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aluna Exemplo' }),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole('navigation', { name: 'Seções do aluno' }),
      ).getByRole('link', { name: 'Lições' }),
    ).toHaveAttribute('aria-current', 'page');
    await waitFor(() =>
      expect(document.title).toBe('Aluna Exemplo · ItsRayssa System'),
    );
  });

  it('caminho desconhecido volta ao Início', async () => {
    await renderApp(freshRepository(), '/nao-existe');
    expect(
      screen.getByRole('heading', { level: 1, name: greeting }),
    ).toBeInTheDocument();
    expect(window.location.pathname).toBe('/');
  });

  it('aluno inexistente mostra aviso, sem quebrar', async () => {
    await renderApp(freshRepository(), '/alunos/sumiu');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Aluno não encontrado' }),
    ).toBeInTheDocument();
  });
});

describe('tema', () => {
  it('alterna entre claro e escuro e lembra a escolha', async () => {
    document.documentElement.dataset.theme = 'light';
    await renderApp(freshRepository());
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Usar tema escuro' })[0]!,
    );
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('itsrayssa-system:theme')).toBe('dark');
    // Os dois botões (barra superior e lateral) acompanham a troca.
    expect(
      screen.getAllByRole('button', { name: 'Usar tema claro' }),
    ).toHaveLength(2);
  });

  it('troca a paleta nas Configurações, lembra a escolha e mantém o modo', async () => {
    document.documentElement.dataset.theme = 'dark';
    await renderApp(freshRepository(), '/configuracoes');
    const cores = screen.getByRole('group', { name: 'Cores do sistema' });
    expect(within(cores).getByRole('radio', { name: 'Padrão' })).toBeChecked();
    expect(document.documentElement.dataset.palette).toBeUndefined();

    fireEvent.click(within(cores).getByRole('radio', { name: 'Rayssa' }));
    expect(document.documentElement.dataset.palette).toBe('rayssa');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem('itsrayssa-system:palette')).toBe('rayssa');
    expect(within(cores).getByRole('radio', { name: 'Rayssa' })).toBeChecked();

    // A Padrão volta a usar os tokens de :root, sem atributo.
    fireEvent.click(within(cores).getByRole('radio', { name: 'Padrão' }));
    expect(document.documentElement.dataset.palette).toBeUndefined();
    expect(localStorage.getItem('itsrayssa-system:palette')).toBe('default');
  });

  it('o Kiwi sem pendências diz que está tudo em dia e fecha com Esc', async () => {
    await renderApp(freshRepository());
    const kiwi = screen.getAllByRole('button', {
      name: 'Kiwi: nenhum aviso',
    })[0]!;
    // Tudo em dia: sem balão de exclamação e de olhos fechados.
    expect(kiwi.querySelector('.kiwi-alert')).toBeNull();
    expect(kiwi.querySelector('.kiwi-art__eye-open')).toBeNull();
    expect(kiwi.querySelector('.kiwi-art__eye')).not.toBeNull();
    fireEvent.click(kiwi);
    const bubble = screen.getByRole('region', { name: 'Avisos do Kiwi' });
    expect(
      within(bubble).getByText('Tudo em dia por aqui!'),
    ).toBeInTheDocument();
    fireEvent.keyDown(within(bubble).getByRole('button', { name: 'Fechar' }), {
      key: 'Escape',
    });
    expect(
      screen.queryByRole('region', { name: 'Avisos do Kiwi' }),
    ).not.toBeInTheDocument();
    expect(kiwi).toHaveFocus();
  });

  it('o Kiwi sai do repouso para andar e volta a parar', async () => {
    // Sorteio fixo: anda de 0,1 até 0,6 da faixa (3 s), virado para a direita.
    vi.spyOn(Math, 'random').mockReturnValue(0);
    await renderApp(freshRepository());
    const kiwi = () => document.querySelector('.sidebar .kiwi')!;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      // Religa o Kiwi para os próximos passos usarem o relógio simulado.
      act(() => setMascotVisible(false));
      act(() => setMascotVisible(true));
      expect(kiwi()).toHaveAttribute('data-action', 'idle');
      act(() => vi.advanceTimersByTime(3_000));
      expect(kiwi()).toHaveAttribute('data-action', 'walk');
      expect(kiwi()).toHaveAttribute('data-facing', 'right');
      act(() => vi.advanceTimersByTime(3_000));
      expect(kiwi()).toHaveAttribute('data-action', 'idle');
    } finally {
      vi.useRealTimers();
    }
  });

  it('o Kiwi fica parado quando o aparelho pede menos movimento', async () => {
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    await renderApp(freshRepository());
    const kiwi = () => document.querySelector('.sidebar .kiwi')!;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      act(() => setMascotVisible(false));
      act(() => setMascotVisible(true));
      act(() => vi.advanceTimersByTime(60_000));
      expect(kiwi()).toHaveAttribute('data-action', 'idle');
    } finally {
      vi.useRealTimers();
    }
  });

  it('com "Sempre animado", o Kiwi se mexe mesmo pedindo menos movimento', async () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: query === '(prefers-reduced-motion: reduce)',
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    await renderApp(freshRepository(), '/configuracoes');
    const kiwi = () => document.querySelector('.sidebar .kiwi')!;
    const motion = screen.getByRole('group', { name: 'Movimento do Kiwi' });
    expect(
      within(motion).getByRole('radio', { name: 'Seguir o aparelho' }),
    ).toBeChecked();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      fireEvent.click(
        within(motion).getByRole('radio', { name: 'Sempre animado' }),
      );
      expect(localStorage.getItem('itsrayssa-system:mascot-motion')).toBe(
        'always',
      );
      // O atributo libera as animações do Kiwi da regra de menos movimento.
      expect(kiwi().closest('.kiwi-mascot')).toHaveAttribute(
        'data-motion',
        'always',
      );
      act(() => vi.advanceTimersByTime(3_000));
      expect(kiwi()).toHaveAttribute('data-action', 'walk');
    } finally {
      vi.useRealTimers();
    }
  });

  it('esconde e mostra o Kiwi pelas Configurações', async () => {
    await renderApp(freshRepository(), '/configuracoes');
    expect(
      screen.getAllByRole('button', { name: /^Kiwi:/ }).length,
    ).toBeGreaterThan(0);
    const option = screen.getByRole('checkbox', { name: /Mostrar o Kiwi/ });
    expect(option).toBeChecked();
    fireEvent.click(option);
    expect(localStorage.getItem('itsrayssa-system:mascot')).toBe('off');
    // Os Kiwis montam depois do carregamento dos dados e só passam a ouvir a
    // preferência num efeito; sob carga, a tela pode atualizar um instante
    // depois do clique.
    await waitFor(() =>
      expect(screen.queryAllByRole('button', { name: /^Kiwi:/ })).toHaveLength(
        0,
      ),
    );
    fireEvent.click(option);
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: /^Kiwi:/ }).length,
      ).toBeGreaterThan(0),
    );
  });
});

describe('enfeites de época', () => {
  it('mostra o enfeite da época e desliga pelas Configurações', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 5, 15, 12) });
    try {
      await renderApp(freshRepository(), '/configuracoes');
      const option = screen.getByRole('checkbox', {
        name: /Enfeites de época/,
      });
      expect(option).toBeChecked();
      expect(
        screen.getByText('Agora: São João, até 30/06/2026.'),
      ).toBeVisible();
      expect(screen.queryByRole('radio', { name: 'Natal' })).toBeNull();
      expect(
        document.querySelector('.season-garland[data-season="saojoao"]'),
      ).not.toBeNull();
      fireEvent.click(option);
      expect(localStorage.getItem('itsrayssa-system:seasonal')).toBe('off');
      await waitFor(() =>
        expect(document.querySelector('.season-garland')).toBeNull(),
      );
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('fluxo da professora', () => {
  it('cadastra aluno, registra aula com lição, vê o progresso e recebe a mensalidade', async () => {
    const repository = await seeded({});
    await renderApp(repository, '/alunos');
    // A aba Lições saiu do menu: cada aluno tem as próprias lições.
    expect(
      within(mainNav()).queryByRole('link', { name: 'Lições' }),
    ).not.toBeInTheDocument();

    // 1. Cadastro do aluno
    fireEvent.click(screen.getByRole('button', { name: 'Novo aluno' }));
    fireEvent.change(screen.getByLabelText('Nome do aluno'), {
      target: { value: 'Aluno Teste' },
    });
    fireEvent.change(screen.getByLabelText('Valor da mensalidade'), {
      target: { value: '40000' },
    });
    const phone = screen.getByLabelText('Telefone ou WhatsApp');
    fireEvent.change(phone, { target: { value: '1191234' } });
    expect(phone).toHaveValue('(11) 9123-4');
    fireEvent.change(phone, { target: { value: '11912345678' } });
    expect(phone).toHaveValue('(11) 91234-5678');
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Precisa de nota fiscal/ }),
    );
    fireEvent.change(screen.getByLabelText('Link do caderno online'), {
      target: { value: 'caderno sem https' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aluno' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Informe um link completo',
    );
    fireEvent.change(screen.getByLabelText('Link do caderno online'), {
      target: { value: 'https://caderno.exemplo.test/aluno' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aluno' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aluno Teste' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Aluno cadastrado.')).toBeInTheDocument();

    // 2. Lições do aluno, na aba Lições da ficha
    const tabs = () =>
      screen.getByRole('navigation', { name: 'Seções do aluno' });
    fireEvent.click(within(tabs()).getByRole('link', { name: 'Lições' }));
    fireEvent.change(screen.getByLabelText('Material'), {
      target: { value: 'Book 1' },
    });
    fireEvent.change(screen.getByLabelText('Lições'), {
      target: { value: 'Unit 1: Greetings\nUnit 2: Family\n' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      '2 lições adicionadas em Book 1.',
    );
    expect(screen.getByText('0 de 2 lições')).toBeInTheDocument();

    // 3. Relatório de aula
    fireEvent.click(screen.getByRole('button', { name: 'Registrar aula' }));
    await screen.findByRole('heading', { level: 1, name: 'Registrar aula' });
    fireEvent.change(screen.getByLabelText('O que vimos'), {
      target: { value: 'Greetings and introductions' },
    });
    fireEvent.click(screen.getByRole('checkbox', { name: /Unit 1/ }));
    fireEvent.click(screen.getByRole('radio', { name: 'Muito bom' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Pouco' }));
    fireEvent.change(screen.getByLabelText('Tarefa de casa'), {
      target: { value: 'Workbook page 4' },
    });
    // O link do caderno vem preenchido do cadastro do aluno.
    expect(screen.getByLabelText('Link do caderno online')).toHaveValue(
      'https://caderno.exemplo.test/aluno',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aula' }));
    expect(await screen.findByText(/registrada\.$/)).toBeInTheDocument();
    expect(screen.getByText('Greetings and introductions')).toBeInTheDocument();
    expect(screen.getByText('Desempenho: Muito bom')).toBeInTheDocument();

    // 4. Lições já feitas
    fireEvent.click(within(tabs()).getByRole('link', { name: 'Lições' }));
    expect(screen.getByText('1 de 2 lições')).toBeInTheDocument();
    expect(
      screen.getByRole('progressbar', { name: 'Progresso em Book 1' }),
    ).toHaveAttribute('aria-valuenow', '1');

    // 5. Mensalidade e nota fiscal
    fireEvent.click(within(tabs()).getByRole('link', { name: 'Financeiro' }));
    fireEvent.click(
      screen.getByRole('button', { name: /^Registrar pagamento:/ }),
    );
    const dialog = await screen.findByRole('dialog', { hidden: true });
    expect(
      within(dialog).getByLabelText('Valor recebido', { selector: 'input' }),
    ).toHaveValue(formatCents(40000));
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar', hidden: true }),
    );
    expect(
      await screen.findByText(/^Pagamento de Aluno Teste/),
    ).toHaveTextContent('registrado');
    expect(
      screen.getByRole('checkbox', { name: /NF emitida/ }),
    ).not.toBeChecked();

    const stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.students).toMatchObject([
      {
        phone: '(11) 91234-5678',
        notebookUrl: 'https://caderno.exemplo.test/aluno',
        needsInvoice: true,
      },
    ]);
    expect(stored.data.reports[0]).toMatchObject({
      topics: 'Greetings and introductions',
      performance: '4',
      portugueseUse: 'little',
      homeworkAssigned: 'Workbook page 4',
      curriculumIds: [stored.data.curriculum[0]!.id],
    });
    expect(stored.data.payments[0]).toMatchObject({
      amountCents: 40000,
      invoiceIssued: false,
    });

    // 6. A NF a emitir aparece no Início e some ao marcar como emitida.
    fireEvent.click(within(mainNav()).getByRole('link', { name: 'Início' }));
    const invoices = screen.getByRole('region', {
      name: 'Notas fiscais a emitir',
    });
    fireEvent.click(
      within(invoices).getByRole('checkbox', { name: /NF emitida/ }),
    );
    await waitFor(() =>
      expect(
        within(invoices).getByText('Nenhuma nota pendente.'),
      ).toBeInTheDocument(),
    );
  });

  it('recusa telefone incompleto', async () => {
    await renderApp(await seeded({}), '/alunos/novo');
    fireEvent.change(screen.getByLabelText('Nome do aluno'), {
      target: { value: 'Aluno Teste' },
    });
    fireEvent.change(screen.getByLabelText('Telefone ou WhatsApp'), {
      target: { value: '912345678' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aluno' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Confira o telefone',
    );
    expect(screen.getByLabelText('Telefone ou WhatsApp')).toHaveFocus();
  });

  it('valida o cadastro e foca o campo com problema', async () => {
    const repository = await seeded({});
    await renderApp(repository, '/alunos/novo');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aluno' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Preencha o nome do aluno.',
    );
    expect(screen.getByLabelText('Nome do aluno')).toHaveFocus();
    expect(screen.getByLabelText('Nome do aluno')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(await repository.load()).toMatchObject({
      data: { students: [] },
    });
  });

  it('aula cancelada guarda só o motivo', async () => {
    const repository = await seeded({ students: [makeStudent()] });
    await renderApp(repository, '/alunos/aluno-1/aulas/nova');
    fireEvent.click(screen.getByRole('radio', { name: 'Cancelamento' }));
    fireEvent.change(screen.getByLabelText('Motivo e combinados'), {
      target: { value: 'Aluno doente; repor na sexta.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aula' }));
    expect(
      await screen.findByText('Aluno doente; repor na sexta.'),
    ).toBeInTheDocument();
    const stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.reports[0]).toMatchObject({
      type: 'cancelled',
      topics: '',
      performance: null,
      notes: 'Aluno doente; repor na sexta.',
    });
  });
});

describe('financeiro', () => {
  const month = monthOf(todayIso());
  const students = [
    makeStudent({
      id: 'ana',
      name: 'Ana Exemplo',
      contractStart: `${month}-01`,
      needsInvoice: true,
    }),
    makeStudent({
      id: 'bea',
      name: 'Bea Exemplo',
      contractStart: `${month}-01`,
    }),
  ];
  const payments = [
    {
      id: 'p1',
      studentId: 'ana',
      month,
      amountCents: 40000,
      paidOn: `${month}-01`,
      invoiceIssued: false,
    },
  ];

  it('filtra, busca e ordena as mensalidades do mês', async () => {
    await renderApp(await seeded({ students, payments }), '/financeiro');
    const region = screen.getByRole('region', { name: /^Mensalidades de/ });
    const names = () =>
      within(region)
        .queryAllByRole('link')
        .map((link) => link.textContent);
    expect(names()).toEqual(['Ana Exemplo', 'Bea Exemplo']);

    fireEvent.click(within(region).getByRole('radio', { name: 'Pagas (1)' }));
    expect(names()).toEqual(['Ana Exemplo']);
    fireEvent.click(
      within(region).getByRole('radio', { name: 'A receber (1)' }),
    );
    expect(names()).toEqual(['Bea Exemplo']);
    fireEvent.click(
      within(region).getByRole('radio', { name: 'NF pendente (1)' }),
    );
    expect(names()).toEqual(['Ana Exemplo']);

    fireEvent.click(within(region).getByRole('radio', { name: 'Todas (2)' }));
    fireEvent.change(
      within(region).getByRole('searchbox', {
        name: 'Buscar aluno nas mensalidades',
      }),
      { target: { value: 'bea' } },
    );
    expect(names()).toEqual(['Bea Exemplo']);
    fireEvent.change(
      within(region).getByRole('searchbox', {
        name: 'Buscar aluno nas mensalidades',
      }),
      { target: { value: 'ninguém' } },
    );
    expect(
      within(region).getByText('Nenhuma mensalidade encontrada'),
    ).toBeInTheDocument();
  });

  it('mostra os vencimentos no calendário e lista os do dia escolhido', async () => {
    await renderApp(await seeded({ students, payments }), '/financeiro');
    const region = screen.getByRole('region', { name: /^Mensalidades de/ });
    fireEvent.click(within(region).getByRole('radio', { name: 'Calendário' }));
    const calendar = within(region).getByRole('table', {
      name: 'Calendário de pagamentos',
    });
    const day = within(calendar).getByRole('button', {
      name: /^10 de .*: 2 vencimentos/,
    });
    expect(
      within(region).queryByRole('link', { name: 'Ana Exemplo' }),
    ).not.toBeInTheDocument();
    fireEvent.click(day);
    expect(day).toHaveAttribute('aria-pressed', 'true');
    expect(
      within(region).getByRole('heading', { name: /^Dia 10 de/ }),
    ).toBeInTheDocument();
    expect(
      within(region)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Ana Exemplo', 'Bea Exemplo']);
    fireEvent.click(within(region).getByRole('button', { name: 'Fechar dia' }));
    expect(day).toHaveAttribute('aria-pressed', 'false');
  });

  it('marca, edita e exclui férias da professora no calendário', async () => {
    const repository = await seeded({ students, payments });
    await renderApp(repository, '/financeiro');
    const region = screen.getByRole('region', { name: /^Mensalidades de/ });
    fireEvent.click(within(region).getByRole('radio', { name: 'Calendário' }));
    const calendar = within(region).getByRole('table', {
      name: 'Calendário de pagamentos',
    });
    // Dia sem vencimento também pode ser escolhido.
    fireEvent.click(
      within(calendar).getByRole('button', {
        name: /^20 de .*: sem vencimentos$/,
      }),
    );
    expect(
      within(region).getByText('Nenhum vencimento neste dia.'),
    ).toBeInTheDocument();
    fireEvent.click(
      within(region).getByRole('button', {
        name: 'Marcar férias a partir deste dia',
      }),
    );
    let dialog = await screen.findByRole('dialog', {
      name: 'Marcar férias',
      hidden: true,
    });
    expect(within(dialog).getByLabelText('Primeiro dia')).toHaveValue(
      `20/${month.slice(5)}/${month.slice(0, 4)}`,
    );
    const last = within(dialog).getByLabelText('Último dia');
    fireEvent.change(last, {
      target: { value: `18${month.slice(5)}${month.slice(0, 4)}` },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar', hidden: true }),
    );
    expect(
      await within(dialog).findByText(/^O último dia precisa ser/),
    ).toBeInTheDocument();
    fireEvent.change(last, {
      target: { value: `22${month.slice(5)}${month.slice(0, 4)}` },
    });
    fireEvent.change(within(dialog).getByLabelText(/^Descrição/), {
      target: { value: 'Viagem' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar', hidden: true }),
    );
    expect(
      await within(region).findByText(/^Férias de 20\/.* a 22\/.* marcadas/),
    ).toBeInTheDocument();
    for (const day of ['20', '21', '22'])
      expect(
        within(calendar).getByRole('button', {
          name: new RegExp(`^${day} de .*férias da professora$`),
        }),
      ).toBeInTheDocument();
    expect(
      within(calendar).getByRole('button', {
        name: /^23 de .*: sem vencimentos$/,
      }),
    ).toBeInTheDocument();
    let stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.timeOff).toMatchObject([
      { start: `${month}-20`, end: `${month}-22`, description: 'Viagem' },
    ]);
    // Só marca o calendário: as mensalidades não mudam.
    expect(stored.data.vacations).toEqual([]);

    fireEvent.click(
      within(region).getAllByRole('button', {
        name: /^Editar férias de 20\//,
      })[0]!,
    );
    dialog = await screen.findByRole('dialog', {
      name: 'Editar férias',
      hidden: true,
    });
    fireEvent.change(within(dialog).getByLabelText('Último dia'), {
      target: { value: `25${month.slice(5)}${month.slice(0, 4)}` },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar', hidden: true }),
    );
    expect(
      await within(region).findByText(/^Férias de 20\/.* a 25\/.* atualizadas/),
    ).toBeInTheDocument();

    fireEvent.click(
      within(region).getAllByRole('button', {
        name: /^Excluir férias de 20\//,
      })[0]!,
    );
    const confirm = await screen.findByRole('dialog', {
      name: 'Excluir estas férias?',
      hidden: true,
    });
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'Excluir férias',
        hidden: true,
      }),
    );
    expect(
      await within(region).findByText(/^Férias de .* excluídas\.$/),
    ).toBeInTheDocument();
    stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.timeOff).toEqual([]);
  });

  it('marca um mês como férias e desfaz', async () => {
    const repository = await seeded({ students, payments });
    await renderApp(repository, '/financeiro');
    fireEvent.click(
      screen.getByRole('button', { name: /^Registrar pagamento: Bea/ }),
    );
    const dialog = await screen.findByRole('dialog', { hidden: true });
    fireEvent.click(
      within(dialog).getByRole('radio', {
        name: 'Férias (não paga)',
        hidden: true,
      }),
    );
    expect(
      within(dialog).queryByLabelText('Valor recebido', { selector: 'input' }),
    ).not.toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar', hidden: true }),
    );
    expect(
      await screen.findByText(/^Férias de Bea Exemplo/),
    ).toBeInTheDocument();
    const region = screen.getByRole('region', { name: /^Mensalidades de/ });
    expect(within(region).getByText('Férias')).toBeInTheDocument();
    expect(
      within(region).getByRole('radio', { name: 'A receber (0)' }),
    ).toBeInTheDocument();
    let stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.vacations).toMatchObject([{ studentId: 'bea', month }]);

    fireEvent.click(
      within(region).getByRole('button', { name: /^Desfazer férias: Bea/ }),
    );
    expect(
      await screen.findByText(/^Férias de Bea Exemplo .* desfeitas/),
    ).toBeInTheDocument();
    stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.vacations).toEqual([]);
  });

  it('registra pagamento antecipado de vários meses pela ficha', async () => {
    const repository = await seeded({ students });
    await renderApp(repository, '/alunos/bea/financeiro');
    fireEvent.click(
      screen.getByRole('button', { name: 'Pagamento antecipado' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Registrar pagamento antecipado',
      hidden: true,
    });
    const field = (name: string) => within(dialog).getByLabelText(name);
    const months = field('Quantos meses?');
    const confirm = () =>
      fireEvent.submit(
        within(dialog).getByRole('form', {
          name: 'Registrar pagamento antecipado',
          hidden: true,
        }),
      );

    fireEvent.change(months, { target: { value: '0' } });
    confirm();
    expect(
      await within(dialog).findByText(/^Informe a quantidade de meses/),
    ).toBeInTheDocument();

    // O total sugerido acompanha a quantidade; a professora aplica o desconto.
    fireEvent.change(months, { target: { value: '2' } });
    expect(field('Valor total recebido')).toHaveValue(
      formatCents(students[1]!.monthlyFeeCents * 2),
    );
    fireEvent.change(field('Valor total recebido'), {
      target: { value: '70000' },
    });
    confirm();
    expect(
      await screen.findByText(
        /^Pagamento antecipado de Bea Exemplo registrado/,
      ),
    ).toBeInTheDocument();

    const stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Esperava dados gravados.');
    expect(stored.data.payments).toEqual(
      [1, 2].map((offset) =>
        expect.objectContaining({
          studentId: 'bea',
          month: addMonthsToMonth(month, offset),
          amountCents: 35000,
          paidOn: todayIso(),
        }),
      ),
    );
    expect(
      screen.getAllByRole('button', { name: /^Desfazer pagamento:/ }),
    ).toHaveLength(2);
  });

  it('mostra o gráfico de ganhos com tabela', async () => {
    await renderApp(await seeded({ students, payments }), '/financeiro');
    const chart = screen.getByRole('region', { name: 'Quanto você ganhou' });
    expect(
      within(chart).getByRole('button', {
        name: /: R\$\s400,00 \(alunos R\$\s400,00, escolas R\$\s0,00\)$/,
      }),
    ).toBeInTheDocument();
    const table = within(chart).getByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(13);
    expect(within(table).getAllByText(/^R\$\s400,00$/)).toHaveLength(2);
  });

  it('mostra as notas fiscais a emitir no menu e no Financeiro', async () => {
    await renderApp(await seeded({ students, payments }), '/financeiro');
    expect(
      within(mainNav()).getByRole('link', {
        name: 'Financeiro: 1 nota fiscal a emitir',
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^1 nota fiscal a emitir/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ver notas' }));
    const invoices = screen.getByRole('region', {
      name: 'Notas fiscais a emitir',
    });
    expect(invoices).toHaveFocus();
    fireEvent.click(
      within(invoices).getByRole('checkbox', { name: /NF emitida/ }),
    );
    await waitFor(() =>
      expect(
        within(mainNav()).getByRole('link', { name: 'Financeiro' }),
      ).toBeInTheDocument(),
    );
    // Nota emitida: o Kiwi fecha os olhos e tira o balão de exclamação.
    const kiwi = screen.getAllByRole('button', {
      name: 'Kiwi: nenhum aviso',
    })[0]!;
    expect(kiwi.querySelector('.kiwi-alert')).toBeNull();
    expect(kiwi.querySelector('.kiwi-art__eye-open')).toBeNull();
  });

  it('o Kiwi avisa a nota fiscal a emitir e leva ao Financeiro', async () => {
    await renderApp(await seeded({ students, payments }));
    // Um Kiwi na barra superior e outro na lateral; o CSS mostra um.
    const kiwi = screen.getAllByRole('button', { name: 'Kiwi: 1 aviso' })[0]!;
    expect(kiwi).toHaveAttribute('aria-expanded', 'false');
    // Com pendência: balão de HQ com exclamação e olhos abertos.
    expect(kiwi.querySelector('.kiwi-alert')).not.toBeNull();
    expect(kiwi.querySelector('.kiwi-art__eye-open')).not.toBeNull();
    fireEvent.click(kiwi);
    expect(kiwi).toHaveAttribute('aria-expanded', 'true');
    // Aberto, o "!" vira o balão de fala.
    expect(kiwi.querySelector('.kiwi-alert')).toBeNull();
    const bubble = screen.getByRole('region', { name: 'Avisos do Kiwi' });
    expect(
      within(bubble).getByText('Você tem 1 nota fiscal a emitir.'),
    ).toBeInTheDocument();
    fireEvent.click(
      within(bubble).getByRole('link', { name: 'Abrir Financeiro' }),
    );
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Financeiro' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('region', { name: 'Avisos do Kiwi' }),
    ).not.toBeInTheDocument();
  });
});

describe('escolas de inglês', () => {
  it('cadastra escola na aba Escolas, registra recebimento com NF e exclui', async () => {
    const repository = freshRepository();
    await renderApp(repository, '/');
    fireEvent.click(within(mainNav()).getByRole('link', { name: 'Escolas' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Escolas' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Nenhuma escola cadastrada')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Nova escola' }));
    await screen.findByRole('heading', { level: 1, name: 'Nova escola' });

    fireEvent.change(screen.getByLabelText('Nome da escola'), {
      target: { value: 'Escola Exemplo' },
    });
    fireEvent.change(screen.getByLabelText(/^Contato responsável/), {
      target: { value: 'Contato Exemplo' },
    });
    fireEvent.change(
      screen.getByLabelText(/^Valor combinado por mês/, { selector: 'input' }),
      { target: { value: '120000' } },
    );
    fireEvent.click(
      screen.getByRole('checkbox', { name: /Precisa de nota fiscal/ }),
    );
    const cnpj = screen.getByLabelText(/^CNPJ/);
    fireEvent.change(cnpj, { target: { value: '11222333000182' } });
    expect(cnpj).toHaveValue('11.222.333/0001-82');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar escola' }));
    expect(await screen.findByText(/^Confira o CNPJ/)).toBeInTheDocument();
    fireEvent.change(cnpj, { target: { value: '11222333000181' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar escola' }));

    expect(await screen.findByText('Escola cadastrada.')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Escola Exemplo' }),
    ).toBeInTheDocument();
    expect(screen.getByText('11.222.333/0001-81')).toBeInTheDocument();
    const months = screen.getByRole('region', { name: 'Pagamentos por mês' });
    expect(within(months).getAllByRole('listitem')).toHaveLength(1);

    fireEvent.click(
      screen.getByRole('button', { name: 'Registrar recebimento' }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Registrar recebimento',
      hidden: true,
    });
    expect(within(dialog).getByLabelText('Escola')).not.toHaveValue('');
    // O valor combinado já vem preenchido.
    expect(
      within(dialog).getByLabelText('Valor recebido', { selector: 'input' }),
    ).toHaveValue(formatCents(120000));
    fireEvent.change(within(dialog).getByLabelText(/^Descrição/), {
      target: { value: 'Aulas do mês' },
    });
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Confirmar', hidden: true }),
    );
    expect(
      await screen.findByText(
        /^Recebimento de Escola Exemplo .* registrado\.$/,
      ),
    ).toBeInTheDocument();
    expect(
      within(months).getByText('Recebido', { selector: '.badge *, .badge' }),
    ).toBeInTheDocument();
    expect(
      within(mainNav()).getByRole('link', {
        name: 'Financeiro: 1 nota fiscal a emitir',
      }),
    ).toBeInTheDocument();

    let stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.schools).toMatchObject([
      {
        name: 'Escola Exemplo',
        contactName: 'Contato Exemplo',
        cnpj: '11.222.333/0001-81',
        monthlyFeeCents: 120000,
        paymentDay: 10,
        needsInvoice: true,
        status: 'active',
      },
    ]);
    expect(stored.data.schoolPayments).toMatchObject([
      {
        amountCents: 120000,
        description: 'Aulas do mês',
        invoiceIssued: false,
      },
    ]);

    fireEvent.click(screen.getByRole('button', { name: 'Editar' }));
    await screen.findByRole('heading', { level: 1, name: 'Editar escola' });
    fireEvent.click(screen.getByRole('button', { name: 'Excluir escola' }));
    const confirm = await screen.findByRole('dialog', {
      name: 'Excluir Escola Exemplo?',
      hidden: true,
    });
    expect(
      within(confirm).getByText(/^O cadastro e 1 recebimento registrado/),
    ).toBeInTheDocument();
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'Excluir escola',
        hidden: true,
      }),
    );
    expect(
      await screen.findByText('Escola Exemplo foi excluída.'),
    ).toBeInTheDocument();
    stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.schools).toEqual([]);
    expect(stored.data.schoolPayments).toEqual([]);
  });
});

describe('lições do aluno', () => {
  it('cada aluno tem as próprias lições, editadas na ficha', async () => {
    const curriculum = [
      { id: 'l1', material: 'Book 1', title: 'Unit 1', order: 1 },
      { id: 'l2', material: 'Book 1', title: 'Unit 2', order: 2 },
    ].map((lesson) => ({ ...lesson, studentId: 'aluno-1' }));
    const repository = await seeded({
      students: [
        makeStudent(),
        makeStudent({ id: 'outro', name: 'Outro Aluno' }),
      ],
      curriculum: [
        ...curriculum,
        {
          id: 'l3',
          material: 'Book 2',
          title: 'Unit A',
          order: 1,
          studentId: 'outro',
        },
        // Lição do antigo catálogo, guardada sem dono: não aparece.
        {
          id: 'l4',
          material: 'Book 3',
          title: 'Unit X',
          order: 1,
          studentId: null,
        },
      ],
    });
    await renderApp(repository, '/alunos/aluno-1/licoes');
    expect(screen.getByText('Unit 1')).toBeInTheDocument();
    expect(screen.getByText('0 de 2 lições')).toBeInTheDocument();
    expect(screen.queryByText('Unit A')).not.toBeInTheDocument();
    expect(screen.queryByText('Unit X')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Editar Unit 1' }));
    const edit = await screen.findByRole('dialog', {
      name: 'Editar lição',
      hidden: true,
    });
    fireEvent.change(within(edit).getByLabelText('Nome da lição'), {
      target: { value: 'Unit 1: Greetings' },
    });
    fireEvent.click(
      within(edit).getByRole('button', { name: 'Salvar', hidden: true }),
    );
    expect(
      await screen.findByText('Lição “Unit 1: Greetings” atualizada.'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Excluir Unit 2' }));
    const confirm = await screen.findByRole('dialog', {
      name: 'Excluir “Unit 2”?',
      hidden: true,
    });
    fireEvent.click(
      within(confirm).getByRole('button', {
        name: 'Excluir lição',
        hidden: true,
      }),
    );
    expect(
      await screen.findByText('Lição “Unit 2” excluída.'),
    ).toBeInTheDocument();

    // No relatório de aula, só as lições deste aluno.
    fireEvent.click(screen.getByRole('button', { name: 'Registrar aula' }));
    await screen.findByRole('heading', { level: 1, name: 'Registrar aula' });
    expect(
      screen.getByRole('checkbox', { name: 'Unit 1: Greetings' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('checkbox', { name: /Unit A|Unit X|Unit 2/ }),
    ).not.toBeInTheDocument();

    const stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.curriculum.map((lesson) => lesson.title)).toEqual([
      'Unit 1: Greetings',
      'Unit A',
      'Unit X',
    ]);
  });
});

describe('aluno sem contrato', () => {
  it('cadastra sem contrato, registra aula e não gera mensalidade', async () => {
    const repository = freshRepository();
    await renderApp(repository, '/alunos/novo');
    fireEvent.change(screen.getByLabelText('Nome do aluno'), {
      target: { value: 'Aluno Avulso' },
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Sem contrato' }));
    expect(
      screen.queryByLabelText('Valor da mensalidade'),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aluno' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aluno Avulso' }),
    ).toBeInTheDocument();
    expect(screen.getAllByText('Sem contrato').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Registrar aula' }));
    await screen.findByRole('heading', { level: 1, name: 'Registrar aula' });
    fireEvent.change(screen.getByLabelText('O que vimos'), {
      target: { value: 'Small talk' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^Salvar/ }));
    await screen.findByRole('heading', { level: 1, name: 'Aluno Avulso' });

    fireEvent.click(
      within(mainNav()).getByRole('link', { name: 'Financeiro' }),
    );
    expect(
      screen.getByText('Nenhuma mensalidade neste mês'),
    ).toBeInTheDocument();
    const stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.students[0]).toMatchObject({ hasContract: false });
    expect(stored.data.reports).toHaveLength(1);
  });
});

describe('aluno sem contrato com mensalidade', () => {
  it('marca "Gera mensalidade" e passa a ser cobrado todo mês', async () => {
    const repository = freshRepository();
    await renderApp(repository, '/alunos/novo');
    fireEvent.change(screen.getByLabelText('Nome do aluno'), {
      target: { value: 'Aluna Mensal' },
    });
    fireEvent.click(screen.getByRole('radio', { name: 'Sem contrato' }));
    expect(
      screen.queryByLabelText('Valor da mensalidade'),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('checkbox', { name: /Gera mensalidade/ }));
    // Início das mensalidades já vem com hoje; sem duração de contrato.
    expect(
      screen.getByLabelText('Início das mensalidades'),
    ).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Duração do contrato (meses)'),
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Valor da mensalidade'), {
      target: { value: '35000' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar aluno' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Aluna Mensal' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Sem contrato, desde/)).toBeInTheDocument();

    const stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.students[0]).toMatchObject({
      hasContract: false,
      chargesMonthly: true,
      billingStart: todayIso(),
      monthlyFeeCents: 35000,
    });

    fireEvent.click(
      within(mainNav()).getByRole('link', { name: 'Financeiro' }),
    );
    const region = await screen.findByRole('region', {
      name: /^Mensalidades de/,
    });
    expect(
      within(region).getByRole('link', { name: 'Aluna Mensal' }),
    ).toBeInTheDocument();
  });
});

describe('renovação de contrato', () => {
  it('pergunta no Início, guarda a resposta e lança a renovação', async () => {
    // Contrato de 6 meses que termina daqui a 10 dias.
    const ending = makeStudent({
      contractStart: addDays(addMonths(todayIso(), -6), 11),
      contractMonths: 6,
    });
    const repository = await seeded({ students: [ending] });
    await renderApp(repository);
    const card = screen.getByRole('region', { name: 'Contratos para renovar' });
    expect(within(card).getByText('Vai renovar?')).toBeInTheDocument();

    fireEvent.click(
      within(card).getByRole('button', {
        name: 'Não vai renovar: Aluna Exemplo',
      }),
    );
    expect(
      await within(card).findByText(/^Aluna Exemplo não vai renovar/),
    ).toBeInTheDocument();
    expect(within(card).getByText('Não vai renovar')).toBeInTheDocument();

    fireEvent.click(
      within(card).getByRole('button', {
        name: 'Mudar resposta sobre a renovação: Aluna Exemplo',
      }),
    );
    fireEvent.click(
      await within(card).findByRole('button', {
        name: 'Vai renovar: Aluna Exemplo',
      }),
    );
    fireEvent.click(
      await within(card).findByRole('button', {
        name: 'Lançar renovação: Aluna Exemplo',
      }),
    );
    const dialog = await screen.findByRole('dialog', {
      name: 'Lançar renovação',
      hidden: true,
    });
    expect(
      within(dialog).getByText(/^O contrato passa a terminar em/),
    ).toBeInTheDocument();
    fireEvent.click(
      within(dialog).getByRole('button', { name: 'Renovar', hidden: true }),
    );
    expect(
      await within(card).findByText(
        /^Contrato de Aluna Exemplo renovado por 6 meses/,
      ),
    ).toBeInTheDocument();
    expect(
      within(card).getByText(
        'Nenhum contrato terminando nos próximos 30 dias.',
      ),
    ).toBeInTheDocument();
    const stored = await repository.load();
    if (stored.status !== 'loaded') throw new Error('Dados não gravados.');
    expect(stored.data.students[0]).toMatchObject({
      contractMonths: 12,
      renewal: null,
    });
  });
});

describe('backup', () => {
  it('registra a data do backup só depois de gravar', async () => {
    const repository = freshRepository();
    await renderApp(repository, '/configuracoes');
    expect(screen.getByText(/Nenhum backup feito ainda/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Fazer backup' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      /Backup gerado: itsrayssa-backup-\d{4}-\d{2}-\d{2}\.json/,
    );
    expect(screen.getByText(/Último backup:/)).toBeInTheDocument();
    expect(downloads).toHaveLength(1);
    expect(await repository.load()).toMatchObject({
      status: 'loaded',
      data: { lastBackupAt: expect.any(String) },
    });
  });

  it('o Início lembra do backup quando há alunos', async () => {
    await renderApp(await seeded({ students: [makeStudent()] }));
    expect(screen.getByText(/Nenhum backup feito ainda/)).toBeInTheDocument();
  });

  it('restaura um backup válido após confirmação', async () => {
    const repository = freshRepository();
    await renderApp(repository, '/configuracoes');
    const backup = createBackupFile(
      {
        ...createInitialData(),
        students: [makeStudent()],
        lastBackupAt: '2026-11-30T12:00:00.000Z',
      },
      new Date('2026-11-30T12:00:00.000Z'),
    );
    const input =
      document.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(input, {
      target: { files: [new File([backup], 'meu-backup.json')] },
    });
    const dialog = await screen.findByRole('dialog', { hidden: true });
    expect(dialog).toHaveTextContent('meu-backup.json');
    fireEvent.click(
      within(dialog).getByRole('button', {
        name: 'Restaurar backup',
        hidden: true,
      }),
    );
    expect(await screen.findByRole('status')).toHaveTextContent('restaurado');
    expect(await repository.load()).toMatchObject({
      data: {
        students: [{ name: 'Aluna Exemplo' }],
        lastBackupAt: '2026-11-30T12:00:00.000Z',
      },
    });
  });

  it('recusa arquivo que não é backup sem alterar nada', async () => {
    const repository = freshRepository();
    await renderApp(repository, '/configuracoes');
    const input =
      document.querySelector<HTMLInputElement>('input[type="file"]')!;
    fireEvent.change(input, {
      target: { files: [new File(['{"kind":"outro"}'], 'x.json')] },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'não é um backup do ItsRayssa System',
    );
    expect(await repository.load()).toEqual({ status: 'empty' });
  });
});

describe('proteção dos dados', () => {
  it('não substitui dados ilegíveis e oferece restaurar backup', async () => {
    const repository: StateRepository<AppData> = {
      ...freshRepository(),
      load: async () => ({
        status: 'protected',
        reason: 'invalid',
        revision: 5,
      }),
    };
    const replace = vi.spyOn(repository, 'replace');
    await renderApp(repository);
    expect(
      screen.getByRole('heading', { level: 1, name: 'Dados protegidos' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Principal' }),
    ).not.toBeInTheDocument();
    expect(replace).not.toHaveBeenCalled();
  });

  it('informa armazenamento indisponível', async () => {
    const repository: StateRepository<AppData> = {
      ...freshRepository(),
      load: async () => ({ status: 'unavailable' }),
    };
    await renderApp(repository);
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Armazenamento indisponível',
      }),
    ).toBeInTheDocument();
  });

  it('avisa quando outra aba gravou antes e não altera a tela', async () => {
    const repository: StateRepository<AppData> = {
      ...freshRepository(),
      save: async () => ({ status: 'conflict' }),
    };
    await renderApp(repository, '/configuracoes');
    fireEvent.click(screen.getByRole('button', { name: 'Fazer backup' }));
    await waitFor(() =>
      expect(
        screen.getByText(/alterados em outra aba ou janela/),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText(/Nenhum backup feito ainda/)).toBeInTheDocument();
    expect(downloads).toHaveLength(0);
  });
});
