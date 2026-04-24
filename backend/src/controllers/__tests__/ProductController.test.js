const ProductController = require('../../src/controllers/ProductController');
const { Product, Category, Review } = require('../../src/models');

jest.mock('../../src/models', () => ({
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

jest.mock('../../src/config/database', () => ({
  sequelize: {
    transaction: jest.fn(),
  },
}));

describe('ProductController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('GET /products with filters', () => {
    it('should return all products with pagination', async (done) => {
      const mockProducts = {
        count: 100,
        rows: [
          { id: 1, name: 'Furadeira', price: 299.90, stock: 10 },
          { id: 2, name: 'Broca Set', price: 49.90, stock: 50 },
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
      done();
    });

    it('should filter products by price range', async (done) => {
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
      done();
    });

    it('should search products by name', async (done) => {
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
      done();
    });

    it('should filter by category', async (done) => {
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
      done();
    });

    it('should handle invalid page numbers', async (done) => {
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
      done();
    });

    it('should return 500 on database error', async (done) => {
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
      done();
    });
  });

  describe('GET /products/:id', () => {
    it('should return product by ID', async (done) => {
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
      done();
    });

    it('should return 404 if product not found', async (done) => {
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
      done();
    });
  });
});
