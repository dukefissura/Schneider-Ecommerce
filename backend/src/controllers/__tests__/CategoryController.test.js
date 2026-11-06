const CategoryController = require('../CategoryController');
const { Category, Product } = require('../../models');
const { sequelize } = require('../../config/database');

jest.mock('../../models', () => ({
  Category: { findByPk: jest.fn(), findAll: jest.fn() },
  Product: { update: jest.fn(), destroy: jest.fn(), count: jest.fn() },
}));

jest.mock('../../config/database', () => ({
  sequelize: { transaction: jest.fn(), literal: jest.fn(), fn: jest.fn(), col: jest.fn() },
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

describe('CategoryController.deleteCategory', () => {
  it('deixa os produtos sem categoria em vez de apagá-los', async () => {
    const categoria = { id: 3, destroy: jest.fn() };
    Category.findByPk.mockResolvedValue(categoria);
    Product.update.mockResolvedValue([5]);
    const res = mockRes();

    await CategoryController.deleteCategory({ params: { id: '3' } }, res);

    expect(Product.destroy).not.toHaveBeenCalled();
    expect(Product.update).toHaveBeenCalledWith({ categoryId: null }, { where: { categoryId: '3' }, transaction });
    expect(categoria.destroy).toHaveBeenCalledWith({ transaction });
    expect(transaction.commit).toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ uncategorizedProducts: 5 }));
  });

  it('desfaz tudo se a exclusão da categoria falhar', async () => {
    Category.findByPk.mockResolvedValue({ id: 3, destroy: jest.fn().mockRejectedValue(new Error('fk')) });
    Product.update.mockResolvedValue([2]);
    const res = mockRes();
    jest.spyOn(console, 'error').mockImplementation(() => {});

    await CategoryController.deleteCategory({ params: { id: '3' } }, res);

    expect(transaction.rollback).toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(500);
  });

  it('404 para categoria inexistente', async () => {
    Category.findByPk.mockResolvedValue(null);
    const res = mockRes();
    await CategoryController.deleteCategory({ params: { id: '9' } }, res);
    expect(res.status).toHaveBeenCalledWith(404);
  });
});
