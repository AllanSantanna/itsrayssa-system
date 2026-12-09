import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Field } from '../forms/Field';
import { Form } from '../forms/Form';
import { FieldError, readCents, readInteger } from '../forms/formReaders';
import { ActionButton } from './ActionButton';
import { ConfirmDialog } from './ConfirmDialog';
import { DateInput } from './DateInput';
import { MoneyInput } from './MoneyInput';
import { NumberStepper } from './NumberStepper';
import { SelectInput } from './SelectInput';

describe('ActionButton', () => {
  it('não envia formulário por engano (type="button" por padrão)', () => {
    const submit = vi.fn((event: Event) => event.preventDefault());
    render(
      <form onSubmit={(event) => submit(event.nativeEvent)}>
        <ActionButton icon="plus">Novo aluno</ActionButton>
      </form>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Novo aluno' }));
    expect(submit).not.toHaveBeenCalled();
  });
});

describe('Field', () => {
  it('nomeia o controle e associa a dica', () => {
    render(
      <Field label="Tipo de aula" hint="Escolha uma opção.">
        <SelectInput
          name="type"
          placeholder="Selecione"
          options={[
            { value: 'normal', label: 'Aula normal' },
            { value: 'replacement', label: 'Reposição' },
          ]}
        />
      </Field>,
    );
    const select = screen.getByRole('combobox', { name: 'Tipo de aula' });
    expect(select).toHaveAccessibleDescription('Escolha uma opção.');
  });

  it('DateInput é nomeado pelo rótulo e não usa o seletor do navegador', () => {
    render(
      <Field label="Data de aniversário">
        <DateInput name="birthday" defaultValue="1995-03-15" />
      </Field>,
    );
    const input = screen.getByLabelText('Data de aniversário');
    expect(input).not.toHaveAttribute('type', 'date');
    expect(input).toHaveValue('15/03/1995');
  });
});

describe('DateInput', () => {
  function renderDate(props: { defaultValue?: string; max?: string } = {}) {
    render(
      <form aria-label="teste">
        <Field label="Data da aula">
          <DateInput name="date" {...props} />
        </Field>
      </form>,
    );
    const form = screen.getByRole('form', { name: 'teste' }) as HTMLFormElement;
    return {
      input: screen.getByLabelText('Data da aula'),
      value: () => new FormData(form).get('date'),
    };
  }

  it('formata enquanto digita e envia a data ISO', () => {
    const { input, value } = renderDate();
    fireEvent.change(input, { target: { value: '15031995' } });
    expect(input).toHaveValue('15/03/1995');
    expect(value()).toBe('1995-03-15');
    fireEvent.change(input, { target: { value: '31/02' } });
    expect(value()).toBe('31/02'); // Incompleta: readDate recusa.
  });

  it('escolhe o dia no calendário e devolve o foco ao campo', () => {
    const { input, value } = renderDate({ defaultValue: '2026-12-08' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Escolher no calendário' }),
    );
    const calendar = screen.getByRole('dialog');
    const selected = screen.getByRole('button', {
      name: '8 de dezembro de 2026, terça-feira',
    });
    expect(selected).toHaveFocus();
    expect(selected).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(selected, { key: 'ArrowRight' });
    const next = screen.getByRole('button', {
      name: '9 de dezembro de 2026, quarta-feira',
    });
    expect(next).toHaveFocus();
    fireEvent.click(next);
    expect(calendar).not.toBeInTheDocument();
    expect(input).toHaveValue('09/12/2026');
    expect(input).toHaveFocus();
    expect(value()).toBe('2026-12-09');
  });

  it('muda de mês pelo teclado e fecha com Esc', () => {
    renderDate({ defaultValue: '2026-12-08' });
    const toggle = screen.getByRole('button', {
      name: 'Escolher no calendário',
    });
    fireEvent.click(toggle);
    fireEvent.keyDown(document.activeElement!, { key: 'PageDown' });
    expect(
      screen.getByRole('button', { name: '8 de janeiro de 2027, sexta-feira' }),
    ).toHaveFocus();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(toggle).toHaveFocus();
  });

  it('escolhe ano e mês rapidamente', () => {
    const { input } = renderDate({ max: '2026-12-08' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Escolher no calendário' }),
    );
    fireEvent.click(screen.getByRole('button', { name: /Escolher mês e ano/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Anos anteriores' }));
    fireEvent.click(screen.getByRole('button', { name: 'Anos anteriores' }));
    fireEvent.click(screen.getByRole('button', { name: '1995' }));
    fireEvent.click(screen.getByRole('button', { name: 'março de 1995' }));
    fireEvent.click(
      screen.getByRole('button', { name: '15 de março de 1995, quarta-feira' }),
    );
    expect(input).toHaveValue('15/03/1995');
  });

  it('não deixa escolher depois do limite', () => {
    renderDate({ defaultValue: '2026-12-08', max: '2026-12-08' });
    fireEvent.click(
      screen.getByRole('button', { name: 'Escolher no calendário' }),
    );
    expect(
      screen.getByRole('button', { name: /^9 de dezembro de 2026/ }),
    ).toBeDisabled();
  });
});

describe('NumberStepper', () => {
  it('ajusta pelos botões e pelo teclado sem sair dos limites', () => {
    render(
      <Field label="Dia do pagamento">
        <NumberStepper label="dia do pagamento" min={1} max={31} />
      </Field>,
    );
    const input = screen.getByLabelText('Dia do pagamento');
    fireEvent.click(
      screen.getByRole('button', { name: 'Aumentar dia do pagamento' }),
    );
    expect(input).toHaveValue('1');
    fireEvent.change(input, { target: { value: '3a1' } });
    expect(input).toHaveValue('31');
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input).toHaveValue('31');
    expect(
      screen.getByRole('button', { name: 'Aumentar dia do pagamento' }),
    ).toBeDisabled();
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    expect(input).toHaveValue('30');
  });
});

describe('MoneyInput', () => {
  it('formata a digitação e envia centavos exatos', () => {
    const received: number[] = [];
    render(
      <Form
        label="Mensalidade"
        onSubmit={(data) => {
          received.push(readCents(data, 'amount', 'o valor'));
        }}
      >
        <Field label="Valor mensal">
          <MoneyInput name="amount" />
        </Field>
        <button type="submit">Salvar</button>
      </Form>,
    );
    const input = screen.getByLabelText('Valor mensal');
    fireEvent.change(input, { target: { value: '35050' } });
    expect(input).toHaveValue('R$ 350,50');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(received).toEqual([35050]);
  });
});

describe('Form', () => {
  it('marca e foca o campo com erro, e limpa na próxima tentativa', async () => {
    render(
      <Form
        label="Contrato"
        onSubmit={(data) => {
          readInteger(data, 'months', 'a duração', { min: 1, max: 36 });
        }}
      >
        <Field label="Duração em meses">
          <NumberStepper label="duração" name="months" min={1} max={36} />
        </Field>
        <button type="submit">Salvar</button>
      </Form>,
    );
    const input = screen.getByLabelText('Duração em meses');
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Informe a duração entre 1 e 36.');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(alert.textContent ?? '');
    expect(input).toHaveFocus();

    fireEvent.change(input, { target: { value: '12' } });
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }));
    await vi.waitFor(() =>
      expect(screen.queryByRole('alert')).not.toBeInTheDocument(),
    );
    expect(input).not.toHaveAttribute('aria-invalid');
  });

  it('FieldError guarda o nome do campo', () => {
    expect(new FieldError('email', 'x').field).toBe('email');
  });
});

describe('ConfirmDialog', () => {
  it('abre com foco em Cancelar e devolve o foco ao fechar', () => {
    const onCancel = vi.fn();
    function Harness({ open }: { open: boolean }) {
      return (
        <>
          <button type="button">Abrir</button>
          {open && (
            <ConfirmDialog
              title="Excluir aluno?"
              confirmLabel="Excluir"
              onConfirm={() => {}}
              onCancel={onCancel}
            >
              <p>Os registros serão apagados.</p>
            </ConfirmDialog>
          )}
        </>
      );
    }
    const { rerender } = render(<Harness open={false} />);
    const opener = screen.getByRole('button', { name: 'Abrir' });
    opener.focus();
    rerender(<Harness open />);
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    fireEvent(
      screen.getByRole('dialog', { hidden: true }),
      new Event('cancel', { cancelable: true }),
    );
    expect(onCancel).toHaveBeenCalledOnce();
    rerender(<Harness open={false} />);
    expect(opener).toHaveFocus();
  });
});
