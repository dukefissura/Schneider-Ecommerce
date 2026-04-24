const OrderController = require('../../src/controllers/OrderController');
const { Order, OrderItem, Product, User } = require('../../src/models');

jest.mock('../../src/models', () => ({
  Order: {
    create: jest.fn(),
    findByPk: jest.fn(),
    findAndCountAll: jest.fn(),
    update: jest.fn(),
  },
  OrderItem: {
    create: jest.fn(),
  },
  Product: {
    findByPk: jest.fn(),
  },
  User: {
    findByPk: jest.fn(),
  },
  sequelize: {
    transaction: jest.fn(),
  },
}));

jest.mock('../../src/services/EmailService', () => ({
  sendOrderConfirmation: jest.fn().mockResolvedValue({}),
}));

jest.mock('../../src/config/database', () => ({
  sequelize: {
    transaction: jest.fn(),
  },
}));

describe('OrderController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /orders', () => {
    it('should create order with valid items', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };

      const sequelize = require('../../src/config/database').sequelize;
      sequelize.transaction.mockResolvedValue(mockTransaction);

      const mockProduct = {
        id: 1,
        name: 'Furadeira',
        price: 299.90,
        stock: 10,
        save: jest.fn(),
      };

      Product.findByPk.mockResolvedValue(mockProduct);

      const mockOrder = {
        id: 1,
        orderNumber: 'ORD-123456',
        userId: 1,
        totalPrice: 599.80,
        status: 'pending',
      };

      Order.create.mockResolvedValue(mockOrder);
      OrderItem.create.mockResolvedValue({
        id: 1,
        orderId: 1,
        productId: 1,
        quantity: 2,
      });

      Order.findByPk.mockResolvedValue({
        ...mockOrder,
        User: { email: 'user@test.com', name: 'João' },
        Items: [],
      });

      const req = {
        body: {
          items: [{ productId: 1, quantity: 2 }],
          shippingAddress: '123 Main St',
        },
        user: { id: 1 },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await OrderController.createOrder(req, res);

      expect(Order.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Order created successfully',
        })
      );
    });

    it('should return 400 if cart is empty', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
      };

      const sequelize = require('../../src/config/database').sequelize;
      sequelize.transaction.mockResolvedValue(mockTransaction);

      const req = {
        body: {
          items: [],
          shippingAddress: '123 Main St',
        },
        user: { id: 1 },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await OrderController.createOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should return 400 if product not found', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };

      const sequelize = require('../../src/config/database').sequelize;
      sequelize.transaction.mockResolvedValue(mockTransaction);

      Product.findByPk.mockResolvedValue(null);

      const req = {
        body: {
          items: [{ productId: 999, quantity: 2 }],
          shippingAddress: '123 Main St',
        },
        user: { id: 1 },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await OrderController.createOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('should return 400 if insufficient stock', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };

      const sequelize = require('../../src/config/database').sequelize;
      sequelize.transaction.mockResolvedValue(mockTransaction);

      const mockProduct = {
        id: 1,
        name: 'Furadeira',
        price: 299.90,
        stock: 2,
      };

      Product.findByPk.mockResolvedValue(mockProduct);

      const req = {
        body: {
          items: [{ productId: 1, quantity: 10 }],
          shippingAddress: '123 Main St',
        },
        user: { id: 1 },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await OrderController.createOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('Insufficient stock'),
        })
      );
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });
  });

  describe('GET /orders/my', () => {
    it('should return user orders with pagination', async () => {
      Order.findAndCountAll.mockResolvedValue({
        count: 5,
        rows: [
          { id: 1, orderNumber: 'ORD-123', totalPrice: 599.80 },
        ],
      });

      const req = {
        user: { id: 1 },
        query: { page: '1', limit: '10' },
      };

      const res = {
        json: jest.fn(),
      };

      await OrderController.getMyOrders(req, res);

      expect(Order.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: 1 },
        })
      );
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          total: 5,
          pages: 1,
          currentPage: 1,
        })
      );
    });
  });

  describe('GET /orders (admin)', () => {
    it('should return all orders filtered by status', async () => {
      Order.findAndCountAll.mockResolvedValue({
        count: 20,
        rows: [
          { id: 1, status: 'pending' },
        ],
      });

      const req = {
        query: { page: '1', limit: '10', status: 'pending' },
      };

      const res = {
        json: jest.fn(),
      };

      await OrderController.getAllOrders(req, res);

      expect(Order.findAndCountAll).toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          total: 20,
        })
      );
    });
  });
});
