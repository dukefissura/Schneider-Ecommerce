import { describe, it, expect } from 'vitest';
import { formatarCep, cepValido, formatarCpf, cpfValido, formatarTelefone, telefoneValido } from './masks';

describe('masks', () => {
  it('formata CEP digitado ou colado de qualquer jeito', () => {
    expect(formatarCep('97500000')).toBe('97500-000');
    expect(formatarCep('CEP 97.500-000')).toBe('97500-000');
    expect(formatarCep('975')).toBe('975');
    expect(cepValido('97500-000')).toBe(true);
    expect(cepValido('9750')).toBe(false);
  });

  it('formata e valida CPF pelos dígitos verificadores', () => {
    expect(formatarCpf('52998224725')).toBe('529.982.247-25');
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('529.982.247-26')).toBe(false);
    expect(cpfValido('111.111.111-11')).toBe(false);
  });

  it('formata celular e fixo', () => {
    expect(formatarTelefone('55999668178')).toBe('(55) 99966-8178');
    expect(formatarTelefone('5534123456')).toBe('(55) 3412-3456');
    expect(telefoneValido('(55) 99966-8178')).toBe(true);
    expect(telefoneValido('5599')).toBe(false);
  });
});
