import { describe, expect, it } from 'vitest';
import {
  centsFromTyping,
  centsToDecimal,
  decimalToCents,
  formatCents,
} from './money';

describe('dinheiro em centavos', () => {
  it('converte decimais sem erro de ponto flutuante', () => {
    expect(decimalToCents('0.29')).toBe(29);
    expect(decimalToCents('150,5')).toBe(15050);
    expect(decimalToCents('1.005')).toBeNull();
    expect(decimalToCents('-3')).toBeNull();
    expect(decimalToCents('')).toBeNull();
  });

  it('gera o decimal canônico', () => {
    expect(centsToDecimal(5)).toBe('0.05');
    expect(centsToDecimal(15050)).toBe('150.50');
  });

  it('preenche a máscara da direita para a esquerda', () => {
    expect(centsFromTyping('')).toBeNull();
    expect(centsFromTyping('1')).toBe(1);
    expect(centsFromTyping('R$ 1,25')).toBe(125);
    expect(centsFromTyping('R$ 0,005')).toBe(5);
  });

  it('formata em reais', () => {
    expect(formatCents(15050)).toMatch(/^R\$\s150,50$/);
  });
});
