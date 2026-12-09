import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { decideWhatsNew } from './presentation';
import type { Release } from './releases';
import { useWhatsNew } from './useWhatsNew';
import { WhatsNewDialog } from './WhatsNewDialog';
import {
  readSeenRelease,
  WHATS_NEW_STORAGE_KEY,
  writeSeenRelease,
} from './whatsNewPreference';

function release(id: string, version: string): Release {
  return {
    id,
    version,
    groups: [
      {
        title: 'Alunos',
        items: [
          {
            id: `item-${id}`,
            title: `Recurso ${version}`,
            description: 'Descrição de exemplo de um recurso publicado.',
            icon: 'users',
          },
        ],
      },
    ],
  };
}

const first = release('2026-12-08', '1.0.0');
const second = release('2027-01-15', '1.1.0');

beforeEach(() => localStorage.clear());

describe('decisão das novidades', () => {
  it('não faz nada sem entradas no catálogo', () => {
    expect(decideWhatsNew([], null, true)).toEqual({ action: 'none' });
  });

  it('instalação nova registra a versão sem abrir a janela', () => {
    expect(decideWhatsNew([first], null, false)).toEqual({
      action: 'register',
      id: first.id,
    });
  });

  it('abre para quem já usava o sistema e ainda não viu a entrada', () => {
    expect(decideWhatsNew([first], null, true)).toEqual({
      action: 'show',
      release: first,
    });
    expect(decideWhatsNew([first, second], first.id, false)).toEqual({
      action: 'show',
      release: second,
    });
  });

  it('não abre de novo uma entrada já vista', () => {
    expect(decideWhatsNew([first, second], second.id, true)).toEqual({
      action: 'none',
    });
  });
});

describe('preferência de novidades vistas', () => {
  it('grava e lê a última entrada vista, sem regredir', () => {
    expect(readSeenRelease()).toBeNull();
    writeSeenRelease(second.id);
    writeSeenRelease(first.id);
    expect(readSeenRelease()).toBe(second.id);
  });

  it('ignora registros em formato desconhecido', () => {
    localStorage.setItem(WHATS_NEW_STORAGE_KEY, '{ruim');
    expect(readSeenRelease()).toBeNull();
    localStorage.setItem(
      WHATS_NEW_STORAGE_KEY,
      JSON.stringify({ version: 2, data: { seen: first.id } }),
    );
    expect(readSeenRelease()).toBeNull();
  });
});

function Harness({
  catalog,
  hasData,
  onHome = true,
}: {
  catalog: readonly Release[];
  hasData: boolean;
  onHome?: boolean;
}) {
  const news = useWhatsNew({ ready: true, hasData, onHome, catalog });
  return news.release ? (
    <WhatsNewDialog release={news.release} onClose={news.close} />
  ) : (
    <p>Sem novidades</p>
  );
}

describe('janela de novidades', () => {
  it('mostra a versão e os itens, e grava a entrada ao fechar', () => {
    const { unmount } = render(<Harness catalog={[first]} hasData />);
    const dialog = screen.getByRole('dialog', {
      name: 'Novidades da versão 1.0.0',
    });
    expect(dialog).toHaveTextContent('Recurso 1.0.0');
    expect(dialog).toHaveTextContent('08/12/2026');
    expect(readSeenRelease()).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Começar a usar' }));
    expect(screen.getByText('Sem novidades')).toBeInTheDocument();
    expect(readSeenRelease()).toBe(first.id);
    unmount();
    render(<Harness catalog={[first]} hasData />);
    expect(screen.getByText('Sem novidades')).toBeInTheDocument();
  });

  it('em instalação nova, só registra a versão', () => {
    render(<Harness catalog={[first]} hasData={false} />);
    expect(screen.getByText('Sem novidades')).toBeInTheDocument();
    expect(readSeenRelease()).toBe(first.id);
  });

  it('espera a professora estar no Início', () => {
    render(<Harness catalog={[first]} hasData onHome={false} />);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(readSeenRelease()).toBeNull();
  });
});
