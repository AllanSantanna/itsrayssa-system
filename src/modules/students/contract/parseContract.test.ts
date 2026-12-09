import { describe, expect, it } from 'vitest';
import { parseContract } from './parseContract';

// Contratos fictícios: nenhum dado real.
const labeled = `
CONTRATO DE PRESTAÇÃO DE SERVIÇOS DE AULAS DE INGLÊS
CONTRATADA: Professora Exemplo, e-mail professora@exemplo.test, telefone (11) 98888-0000.
CONTRATANTE: MARIA DA SILVA EXEMPLO, brasileira, nascida em 15/03/1995, CPF 000.000.000-00,
e-mail maria@exemplo.test, celular (21) 99999-1234, residente na Rua Fictícia, 10.
CLÁUSULA PRIMEIRA. As aulas terão início em 1º de fevereiro de 2027.
CLÁUSULA SEGUNDA. O prazo do contrato é de 6 (seis) meses.
CLÁUSULA TERCEIRA. O CONTRATANTE pagará a mensalidade de R$ 450,00 até o dia 10 de cada mês.
Multa por atraso: R$ 20,00.
`;

describe('parseContract', () => {
  it('lê os dados do aluno no trecho do CONTRATANTE, não os da professora', () => {
    expect(parseContract(labeled)).toEqual({
      name: 'Maria da Silva Exemplo',
      email: 'maria@exemplo.test',
      phone: '(21) 99999-1234',
      birthday: '1995-03-15',
      contractStart: '2027-02-01',
      contractMonths: 6,
      paymentDay: 10,
      monthlyFeeCents: 45000,
    });
  });

  it('usa a vigência "de ... a ..." para início e duração', () => {
    expect(
      parseContract(
        'Aluno: João Teste. Vigência de 01/03/2027 a 31/08/2027. Valor mensal R$ 1.200,00, vencimento todo dia 5.',
      ),
    ).toMatchObject({
      name: 'João Teste',
      contractStart: '2027-03-01',
      contractMonths: 6,
      paymentDay: 5,
      monthlyFeeCents: 120000,
    });
  });

  it('sem rótulos, aceita só valores únicos e deixa o ambíguo de fora', () => {
    const draft = parseContract(
      'Contato: a@exemplo.test ou b@exemplo.test. Valores: R$ 100,00 e R$ 200,00.',
    );
    expect(draft.email).toBeUndefined();
    expect(draft.monthlyFeeCents).toBeUndefined();
    expect(draft.name).toBeUndefined();
  });

  it('não confunde CPF ou CEP com telefone e ignora datas inválidas', () => {
    const draft = parseContract(
      'CONTRATANTE: Ana Teste, CPF 123.456.789-00, CEP 01234-567, nascida em 31/02/1990.',
    );
    expect(draft.phone).toBeUndefined();
    expect(draft.birthday).toBeUndefined();
    expect(draft.name).toBe('Ana Teste');
  });

  it('texto vazio (PDF escaneado) não preenche nada', () => {
    expect(parseContract('')).toEqual({});
  });
});
