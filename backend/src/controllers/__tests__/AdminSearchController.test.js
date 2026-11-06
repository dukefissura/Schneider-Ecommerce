jest.mock('../../models', () => ({
  Product: { findAll: jest.fn() },
  Order: { findAll: jest.fn() },
  User: { findAll: jest.fn() },
}));

const { buscar } = require('../AdminSearchController');
const { Product, Order, User } = require('../../models');

const mockRes = () => { const r = {}; r.status = jest.fn(() => r); r.json = jest.fn(() => r); return r; };

beforeEach(() => jest.clearAllMocks());

describe('busca do admin', () => {
  it('termo curto não consulta o banco', async () => {
    const res = mockRes();
    await buscar({ query: { q: 'a' } }, res);
    expect(Product.findAll).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith({ produtos: [], pedidos: [], clientes: [] });
  });

  it('procura nos três grupos e só entre clientes (não admins)', async () => {
    Product.findAll.mockResolvedValue([{ id: 1 }]);
    Order.findAll.mockResolvedValue([]);
    User.findAll.mockResolvedValue([]);
    const res = mockRes();
    await buscar({ query: { q: 'torneira' } }, res);
    expect(User.findAll.mock.calls[0][0].where.role).toBe('customer');
    expect(res.json.mock.calls[0][0].produtos).toEqual([{ id: 1 }]);
  });
});
