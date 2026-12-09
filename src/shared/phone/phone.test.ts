import { describe, expect, it } from 'vitest';
import { editPhone, formatPhone, isCompletePhone } from './phone';

describe('formatPhone', () => {
  it.each([
    ['', ''],
    ['1', '(1'],
    ['11', '(11'],
    ['119', '(11) 9'],
    ['1191234', '(11) 9123-4'],
    ['1131234567', '(11) 3123-4567'],
    ['11912345678', '(11) 91234-5678'],
    ['(11)91234-5678', '(11) 91234-5678'],
    ['119123456789999', '(11) 91234-5678'],
    ['+55 11 91234-5678', '+55 (11) 91234-5678'],
  ])('%s → %s', (typed, shown) => {
    expect(formatPhone(typed)).toBe(shown);
  });

  it('reconhece telefone completo com DDD', () => {
    expect(isCompletePhone('(11) 91234-5678')).toBe(true);
    expect(isCompletePhone('(11) 3123-4567')).toBe(true);
    expect(isCompletePhone('+55 (11) 91234-5678')).toBe(true);
    expect(isCompletePhone('91234-5678')).toBe(false);
    expect(isCompletePhone('(11) 9123')).toBe(false);
  });
});

describe('editPhone', () => {
  it('apagar o hífen apaga o dígito antes dele', () => {
    // "(11) 91234-5678" sem o "-" (cursor logo depois do 4).
    // Sobram 10 dígitos: passa ao formato de fixo.
    expect(editPhone('(11) 91234-5678', '(11) 912345678', 10)).toBe(
      '(11) 9123-5678',
    );
  });

  it('apagar do fim continua normal', () => {
    expect(editPhone('(11) 91234-5678', '(11) 91234-567', 14)).toBe(
      '(11) 9123-4567',
    );
  });
});
