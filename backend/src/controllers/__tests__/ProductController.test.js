const ProductController = require('../ProductController');
const { Product, Category, Review } = require('../../models');

jest.mock('../../models', () => ({
  Product: {
    findAndCountAll: jest.fn(),
    findByPk: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    destroy: jest.fn(),
  },
  Category: {
    findAll: jest.fn(),
    findByPk: jest.fn(),
  },
  Review: {
    findAndCountAll: jest.fn(),
  },
  sequelize: {
    literal: jest.fn(),
    where: jest.fn(),
    fn: jest.fn(),
  },
}));

// O ProductController importa o sequelize de config/database (nao de models),
// e usa literal/where para as subqueries de nota media — sem esses metodos no
// mock, getAllProducts estoura TypeError e cai no catch com 500.
jest.mock('../../config/database', () => ({
  sequelize: {
    transaction: jest.fn(),
    literal: jest.fn((sql) => ({ __literal: sql })),
    escape: jest.fn((v) => `'${v}'`),
    where: jest.fn((left, right) => ({ __where: [left, right] })),
    fn: jest.fn(),
    col: jest.fn(),
  },
}));

describe('ProductController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /products with filters', () => {
    it('should return all products with pagination', async () => {
      const mockProducts = {
        count: 100,
        rows: [
          { dataValues: { id: 1, name: 'Furadeira', price: 299.90, stock: 10 }, Reviews: [] },
          { dataValues: { id: 2, name: 'Broca Set', price: 49.90, stock: 50 }, Reviews: [] },
        ],
      };

      Product.findAndCountAll.mockResolvedValue(mockProducts);

      const req = {
        query: { page: '1', limit: '10' },
      };

      const res = {
        json: jest.fn(),
      };

      await ProductController.getAllProducts(req, res);

      expect(Product.findAndCountAll).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          total: 100,
          pages: 10,
          currentPage: 1,
          data: expect.arrayContaining([
            expect.objectContaining({ name: 'Furadeira' }),
          ]),
        })
      );
    });

    it('should filter products by price range', async () => {
      const mockProducts = {
        count: 5,
        rows: [{ id: 1, name: 'Furadeira', price: 299.90 }],
      };

      Product.findAndCountAll.mockResolvedValue(mockProducts);

      const req = {
        query: {
          minPrice: '100',
          maxPrice: '500',
          page: '1',
          limit: '10',
        },
      };

      const res = {
        json: jest.fn(),
      };

      await ProductController.getAllProducts(req, res);

      expect(Product.findAndCountAll).toHaveBeenCalled();
      const callArgs = Product.findAndCountAll.mock.calls[0][0];
      expect(callArgs).toHaveProperty('where');
    });

    it('should search products by name', async () => {
      const mockProducts = {
        count: 1,
        rows: [{ id: 1, name: 'Furadeira Bosch', price: 299.90 }],
      };

      Product.findAndCountAll.mockResolvedValue(mockProducts);

      const req = {
        query: {
          search: 'Furadeira',
          page: '1',
          limit: '10',
        },
      };

      const res = {
        json: jest.fn(),
      };

      await ProductController.getAllProducts(req, res);

      expect(Product.findAndCountAll).toHaveBeenCalled();
    });

    it('should filter by category', async () => {
      const mockProducts = {
        count: 20,
        rows: [{ id: 1, categoryId: 5, name: 'Furadeira' }],
      };

      Product.findAndCountAll.mockResolvedValue(mockProducts);

      const req = {
        query: {
          categoryId: '5',
          page: '1',
          limit: '10',
        },
      };

      const res = {
        json: jest.fn(),
      };

      await ProductController.getAllProducts(req, res);

      expect(Product.findAndCountAll).toHaveBeenCalled();
    });

    it('should handle invalid page numbers', async () => {
      const req = {
        query: { page: '0', limit: '10' },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      Product.findAndCountAll.mockResolvedValue({
        count: 0,
        rows: [],
      });

      await ProductController.getAllProducts(req, res);

      expect(Product.findAndCountAll).toHaveBeenCalled();
    });

    it('should return 500 on database error', async () => {
      Product.findAndCountAll.mockRejectedValue(
        new Error('Database error')
      );

      const req = {
        query: { page: '1', limit: '10' },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await ProductController.getAllProducts(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('GET /products/:id', () => {
    it('should return product by ID', async () => {
      const mockProduct = {
        id: 1,
        name: 'Furadeira',
        price: 299.90,
        stock: 10,
        description: 'Furadeira potente',
      };

      Product.findByPk.mockResolvedValue(mockProduct);

      const req = {
        params: { id: '1' },
      };

      const res = {
        json: jest.fn(),
      };

      await ProductController.getProductById(req, res);

      expect(Product.findByPk).toHaveBeenCalledWith('1', expect.any(Object));
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Furadeira' })
      );
    });

    it('should return 404 if product not found', async () => {
      Product.findByPk.mockResolvedValue(null);

      const req = {
        params: { id: '999' },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await ProductController.getProductById(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Product not found',
      });
    });
  });

  describe('GET /products/suggest', () => {
    const mockRes = () => {
      const res = {};
      res.status = jest.fn(() => res);
      res.json = jest.fn(() => res);
      return res;
    };

    it('não consulta o banco com menos de 2 caracteres', async () => {
      const res = mockRes();
      await ProductController.suggestProducts({ query: { q: 'a' } }, res);
      expect(Product.findAndCountAll).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ total: 0, data: [] });
    });

    it('devolve poucos campos, preço numérico e o total para "ver todos"', async () => {
      Product.findAndCountAll.mockResolvedValue({
        count: 23,
        rows: [{ dataValues: { id: 5, name: 'Torneira Gourmet', price: '129.90', image: '/x.png', stock: 3, description: 'longa' } }],
      });
      const res = mockRes();

      await ProductController.suggestProducts({ query: { q: 'torn' } }, res);

      const args = Product.findAndCountAll.mock.calls[0][0];
      expect(args.limit).toBe(8);
      expect(args.where.active).toBe(true);
      expect(res.json).toHaveBeenCalledWith({
        total: 23,
        data: [{ id: 5, name: 'Torneira Gourmet', price: 129.9, image: '/x.png', stock: 3 }],
      });
    });
  });

  describe('ordenação por mais vendidos', () => {
    it('ordena por unidades vendidas em pedidos pagos, não por estoque', async () => {
      Product.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await ProductController.getAllProducts({ query: { sortBy: 'bestsellers' } }, res);

      const { sequelize } = require('../../config/database');
      const sqls = sequelize.literal.mock.calls.map(([sql]) => sql);
      expect(sqls.some((sql) => sql.includes("paymentStatus = 'completed'"))).toBe(true);
      const { order } = Product.findAndCountAll.mock.calls[0][0];
      expect(JSON.stringify(order)).not.toContain('"stock"');
    });
  });
});

describe('getAllProducts com ids', () => {
  it('filtra pelos ids validos e ignora lixo', async () => {
    Product.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
    const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
    await ProductController.getAllProducts({ query: { ids: '3,abc,1,3,-2' } }, res);
    const where = Product.findAndCountAll.mock.calls[0][0].where;
    expect(where.id[require('sequelize').Op.in]).toEqual([3, 1]);
  });

  it('ids sem nenhum valido devolve lista vazia sem consultar', async () => {
    const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };
    await ProductController.getAllProducts({ query: { ids: 'x,y' } }, res);
    expect(Product.findAndCountAll).not.toHaveBeenCalled();
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ data: [] }));
  });
});
