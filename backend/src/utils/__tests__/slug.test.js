const { slugify, caminhoDoProduto, idDoCaminho } = require('../slug');

describe('slug do produto', () => {
  it('tira acento e símbolo, mantém o id no fim', () => {
    expect(slugify('Torneira Gourmet Monocomando — Inox 1/2"')).toBe('torneira-gourmet-monocomando-inox-1-2');
    expect(caminhoDoProduto({ id: 7, name: 'Cimento CP-II 50kg' })).toBe('/produto/cimento-cp-ii-50kg-7');
    expect(caminhoDoProduto({ id: 8, name: '***' })).toBe('/produto/8');
  });

  it('lê o id do endereço novo e do antigo', () => {
    expect(idDoCaminho('/produto/cimento-cp-ii-50kg-7')).toBe(7);
    expect(idDoCaminho('/produto/7')).toBe(7);
    expect(idDoCaminho('/products/7')).toBe(7);
    expect(idDoCaminho('/produto/sem-id')).toBeNull();
  });
});
