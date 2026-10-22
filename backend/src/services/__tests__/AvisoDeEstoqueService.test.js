jest.mock('../../models', () => ({
  Product: { findByPk: jest.fn() },
  AvisoDeEstoque: { findOrCreate: jest.fn(), destroy: jest.fn(), findAll: jest.fn() },
}));
jest.mock('../EmailService', () => ({ sendAvisoDeEstoque: jest.fn() }));

const { Product, AvisoDeEstoque } = require('../../models');
const EmailService = require('../EmailService');
const Servico = require('../AvisoDeEstoqueService');

const produtoMudado = (antes, agora) => ({
  id: 9, stock: agora,
  changed: (campo) => campo === 'stock' && antes !== agora,
  previous: () => antes,
});

describe('AvisoDeEstoqueService', () => {
  beforeEach(() => jest.clearAllMocks());

  it('só inscreve produto ativo e esgotado; token só para quem criou', async () => {
    Product.findByPk.mockResolvedValueOnce({ id: 9, stock: 3, active: true });
    expect(await Servico.inscrever(9, 'a@b.com')).toEqual({ status: 'tem-estoque' });

    Product.findByPk.mockResolvedValueOnce({ id: 9, stock: 0, active: true });
    AvisoDeEstoque.findOrCreate.mockResolvedValueOnce([{ token: 'abc' }, true]);
    expect(await Servico.inscrever(9, 'a@b.com')).toEqual({ status: 'inscrito', token: 'abc' });

    Product.findByPk.mockResolvedValueOnce({ id: 9, stock: 0, active: true });
    AvisoDeEstoque.findOrCreate.mockResolvedValueOnce([{ token: 'abc' }, false]);
    expect(await Servico.inscrever(9, 'a@b.com')).toEqual({ status: 'inscrito' });
  });

  it('avisa uma vez e apaga o pedido; falha de envio mantém para a próxima', async () => {
    Product.findByPk.mockResolvedValue({ id: 9, name: 'Torneira', stock: 2, active: true });
    const ok = { email: 'a@b.com', destroy: jest.fn() };
    const falha = { email: 'c@d.com', destroy: jest.fn() };
    AvisoDeEstoque.findAll.mockResolvedValue([ok, falha]);
    EmailService.sendAvisoDeEstoque.mockResolvedValueOnce({}).mockRejectedValueOnce(new Error('rede'));

    expect(await Servico.avisar(9)).toBe(1);
    expect(ok.destroy).toHaveBeenCalled();
    expect(falha.destroy).not.toHaveBeenCalled();
  });

  it('dispara só quando o estoque sai do zero, e depois do commit', () => {
    const afterCommit = jest.fn();
    Servico.aoMudarEstoque(produtoMudado(5, 8), { transaction: { afterCommit } });
    Servico.aoMudarEstoque(produtoMudado(0, 0), { transaction: { afterCommit } });
    expect(afterCommit).not.toHaveBeenCalled();

    Servico.aoMudarEstoque(produtoMudado(0, 4), { transaction: { afterCommit } });
    expect(afterCommit).toHaveBeenCalledTimes(1);
  });
});
