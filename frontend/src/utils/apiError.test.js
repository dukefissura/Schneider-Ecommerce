import { describe, it, expect } from 'vitest';
import { camposDoErro, mensagemDeErro } from './apiError';

describe('apiError', () => {
  it('usa a mensagem do servidor, mas não "Server error"', () => {
    expect(mensagemDeErro({ response: { data: { message: 'CEP com 8 dígitos.' } } }, 'padrão')).toBe('CEP com 8 dígitos.');
    expect(mensagemDeErro({ response: { data: { message: 'Server error' } } }, 'padrão')).toBe('padrão');
  });

  it('sem resposta é falta de conexão', () => {
    expect(mensagemDeErro({ request: {} }, 'padrão')).toMatch(/Sem conexão/);
  });

  it('lê os erros por campo da validação do servidor', () => {
    const err = { response: { data: { message: 'Confira os campos marcados.', error: { code: 'VALIDACAO', fields: { cep: 'CEP com 8 dígitos.' } } } } };
    expect(camposDoErro(err)).toEqual({ cep: 'CEP com 8 dígitos.' });
    expect(camposDoErro(new Error('x'))).toEqual({});
  });
});
