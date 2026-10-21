const CartController = require('../CartController');
const { CartItem, Product } = require('../../models');
const { sequelize } = require('../../config/database');

jest.mock('../../models', () => ({
  CartItem: { findAll: jest.fn(), destroy: jest.fn(), bulkCreate: jest.fn() },
  Product: { findAll: jest.fn() },
}));

jest.mock('../../config/database', () => ({
  sequelize: { transaction: jest.fn() },
}));

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

const transaction = { commit: jest.fn(), rollback: jest.fn() };

beforeEach(() => {
  jest.clearAllMocks();
  sequelize.transaction.mockResolvedValue(transaction);
});

describe('CartController', () => {
  describe('normalizarItens', () => {
    const normalizar = CartController._normalizarItens;

    it('soma linhas repetidas do mesmo produto', () => {
      const r = normalizar([{ productId: 1, quantity: 2 }, { productId: '1', quantity: '3' }]);
      expect(r).toEqual({ ok: true, itens: [{ productId: 1, quantity: 5 }] });
    });

    it('descarta preço e qualquer outro campo enviado pelo cliente', () => {
      const r = normalizar([{ productId: 4, quantity: 1, price: 0.01, name: 'x' }]);
      expect(r.itens[0]).toEqual({ productId: 4, quantity: 1 });
    });

    it('recusa quantidade zero, negativa ou não inteira', () => {
      expect(normalizar([{ productId: 1, quantity: 0 }]).ok).toBe(false);
      expect(normalizar([{ productId: 1, quantity: -2 }]).ok).toBe(false);
      expect(normalizar([{ productId: 'abc', quantity: 1 }]).ok).toBe(false);
    });

    it('recusa corpo que não é lista', () => {
      expect(normalizar({ productId: 1 }).ok).toBe(false);
    });
  });

  describe('getCart', () => {
    it('devolve o preço atual do catálogo e separa produto desativado', async () => {
      CartItem.findAll.mockResolvedValue([
        { productId: 1, quantity: 2, Product: { id: 1, name: 'Torneira', price: '89.90', active: true, stock: 5, compareAtPrice: null } },
        { productId: 2, quantity: 1, Product: { id: 2, name: 'Velho', price: '10.00', active: false } },
        { productId: 3, quantity: 1, Product: null },
      ]);
      const res = mockRes();

      await CartController.getCart({ user: { id: 9 } }, res);

      expect(CartItem.findAll).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 9 } }));
      const body = res.json.mock.calls[0][0];
      expect(body.items).toHaveLength(1);
      expect(body.items[0]).toMatchObject({ id: 1, price: 89.9, quantity: 2 });
      expect(body.unavailable).toEqual([2, 3]);
    });
  });

  describe('previewCart', () => {
    it('devolve dados do catálogo para o carrinho de visitante sem gravar nada', async () => {
      Product.findAll.mockResolvedValue([
        { id: 1, name: 'Torneira', price: '99.00', active: true, stock: 0 },
      ]);
      const res = mockRes();

      await CartController.previewCart({ body: { items: [{ productId: 1, quantity: 2 }, { productId: 5, quantity: 1 }] } }, res);

      expect(CartItem.destroy).not.toHaveBeenCalled();
      expect(CartItem.bulkCreate).not.toHaveBeenCalled();
      const body = res.json.mock.calls[0][0];
      expect(body.items[0]).toMatchObject({ id: 1, price: 99, stock: 0, quantity: 2 });
      expect(body.unavailable).toEqual([5]);
    });
  });

  describe('replaceCart', () => {
    it('grava só produtos ativos e sempre com o userId do token', async () => {
      Product.findAll.mockResolvedValue([{ id: 1 }]);
      CartItem.findAll.mockResolvedValue([]);
      const res = mockRes();

      await CartController.replaceCart({
        user: { id: 9 },
        body: { items: [{ productId: 1, quantity: 2, userId: 666 }, { productId: 99, quantity: 1 }] },
      }, res);

      expect(CartItem.destroy).toHaveBeenCalledWith({ where: { userId: 9 }, transaction });
      expect(CartItem.bulkCreate).toHaveBeenCalledWith([{ userId: 9, productId: 1, quantity: 2 }], { transaction });
      expect(transaction.commit).toHaveBeenCalled();
    });

    it('carrinho vazio limpa sem inserir nada', async () => {
      CartItem.findAll.mockResolvedValue([]);
      const res = mockRes();

      await CartController.replaceCart({ user: { id: 9 }, body: { items: [] } }, res);

      expect(CartItem.destroy).toHaveBeenCalled();
      expect(CartItem.bulkCreate).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ items: [], unavailable: [] });
    });

    it('responde 400 sem abrir transação quando o corpo é inválido', async () => {
      const res = mockRes();
      await CartController.replaceCart({ user: { id: 9 }, body: { items: [{ productId: 1, quantity: 0 }] } }, res);
      expect(res.status).toHaveBeenCalledWith(400);
      expect(sequelize.transaction).not.toHaveBeenCalled();
    });

    it('desfaz a transação se o banco falhar', async () => {
      Product.findAll.mockResolvedValue([{ id: 1 }]);
      CartItem.destroy.mockRejectedValue(new Error('db down'));
      const res = mockRes();
      jest.spyOn(console, 'error').mockImplementation(() => {});

      await CartController.replaceCart({ user: { id: 9 }, body: { items: [{ productId: 1, quantity: 1 }] } }, res);

      expect(transaction.rollback).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
