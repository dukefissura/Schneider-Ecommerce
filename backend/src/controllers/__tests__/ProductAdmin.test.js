jest.mock('../../models', () => ({
  Product: { findAndCountAll: jest.fn(), findAll: jest.fn(), findByPk: jest.fn(), count: jest.fn(), update: jest.fn(), create: jest.fn() },
  Category: { findByPk: jest.fn() },
  Review: {},
  OrderItem: { count: jest.fn() },
  ProductImage: { create: jest.fn() },
  StockMovement: { create: jest.fn() },
}));
jest.mock('../../config/database', () => ({
  sequelize: { transaction: jest.fn(), literal: jest.fn(), where: jest.fn(), fn: jest.fn(), col: jest.fn() },
}));

const ProductController = require('../ProductController');
const { Product, OrderItem, StockMovement } = require('../../models');
const { sequelize } = require('../../config/database');

const mockRes = () => {
  const r = {};
  r.status = jest.fn(() => r);
  r.json = jest.fn(() => r);
  r.setHeader = jest.fn();
  r.send = jest.fn();
  return r;
};
const transaction = { commit: jest.fn(), rollback: jest.fn(), LOCK: { UPDATE: 'UPDATE' } };

beforeEach(() => {
  jest.clearAllMocks();
  sequelize.transaction.mockResolvedValue(transaction);
});

describe('lista do admin', () => {
  it('não filtra por ativo por padrão (inativos aparecem) e conta os dois', async () => {
    Product.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
    Product.count.mockResolvedValueOnce(8).mockResolvedValueOnce(3);
    const res = mockRes();
    await ProductController.adminList({ query: {} }, res);
    expect(Product.findAndCountAll.mock.calls[0][0].where).toEqual({});
    expect(res.json.mock.calls[0][0].contagem).toEqual({ ativos: 8, inativos: 3 });
  });

  it('filtra inativos quando pedido', async () => {
    Product.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
    Product.count.mockResolvedValue(0);
    await ProductController.adminList({ query: { status: 'inativos' } }, mockRes());
    expect(Product.findAndCountAll.mock.calls[0][0].where).toEqual({ active: false });
  });
});

describe('ações em massa', () => {
  it('reajuste em prévia calcula no servidor, arredonda ao centavo e não grava', async () => {
    Product.findAll.mockResolvedValue([{ id: 1, name: 'Torneira', price: '389.00' }, { id: 2, name: 'Tomada', price: '12.50' }]);
    const res = mockRes();
    await ProductController.bulkUpdate({ body: { ids: [1, 2], acao: 'reajuste', percentual: 7.5, previa: true } }, res);
    expect(res.json.mock.calls[0][0].mudancas).toEqual([
      { id: 1, nome: 'Torneira', de: 389, para: 418.18 },
      { id: 2, nome: 'Tomada', de: 12.5, para: 13.44 },
    ]);
    expect(Product.update).not.toHaveBeenCalled();
    expect(transaction.rollback).toHaveBeenCalled();
  });

  it('recusa reajuste fora da faixa', async () => {
    const res = mockRes();
    await ProductController.bulkUpdate({ body: { ids: [1], acao: 'reajuste', percentual: -95 } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
  });
});

describe('exclusão', () => {
  it('produto já vendido não é excluído (409) — desativar tira da loja', async () => {
    const produto = { destroy: jest.fn() };
    Product.findByPk.mockResolvedValue(produto);
    OrderItem.count.mockResolvedValue(3);
    const res = mockRes();
    await ProductController.deleteProduct({ params: { id: 1 } }, res);
    expect(res.status).toHaveBeenCalledWith(409);
    expect(produto.destroy).not.toHaveBeenCalled();
  });
});

describe('importação por planilha', () => {
  it('só atualiza SKU existente, aponta erros por linha e registra o estoque no livro', async () => {
    const p = { id: 1, sku: 'T1', name: 'Torneira', price: '389.00', stock: 4, active: true, update: jest.fn() };
    Product.findAll.mockResolvedValue([p]);
    const res = mockRes();
    await ProductController.importCsv({ body: { linhas: [{ sku: 'T1', preco: '399,90', estoque: '10' }, { sku: 'X9', preco: '1' }] }, user: { id: 5 } }, res);
    const corpo = res.json.mock.calls[0][0];
    expect(corpo.atualizados).toBe(1);
    expect(corpo.erros).toEqual([{ linha: 3, sku: 'X9', motivo: 'SKU não encontrado' }]);
    expect(p.update).toHaveBeenCalledWith({ price: 399.9, stock: 10 }, { transaction });
    expect(StockMovement.create).toHaveBeenCalledWith(expect.objectContaining({ productId: 1, type: 'adjustment', quantity: 10 }), { transaction });
  });
});

describe('exportação', () => {
  it('neutraliza fórmula no começo do campo (planilha não executa nada)', async () => {
    Product.findAll.mockResolvedValue([{ sku: 'S1', name: '=HYPERLINK("x")', Category: null, price: '10', compareAtPrice: null, stock: 1, minStock: null, active: true }]);
    const res = mockRes();
    await ProductController.exportCsv({}, res);
    expect(res.send.mock.calls[0][0]).toContain(`"'=HYPERLINK(""x"")"`);
  });
});
