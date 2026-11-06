const OrderController = require('../OrderController');
const { Order, OrderItem, Product, User, ShippingMethod, ShippingSetting, StockMovement } = require('../../models');

jest.mock('../../models', () => ({
  Order: {
    create: jest.fn(),
    findByPk: jest.fn(),
    findAndCountAll: jest.fn(),
    update: jest.fn(),
    count: jest.fn(),
  },
  OrderItem: {
    create: jest.fn(),
  },
  Product: {
    findByPk: jest.fn(),
    // O controller decrementa o estoque com WHERE stock >= qty enquanto
    // segura o lock da linha; sem este mock o fluxo feliz nunca chega ao
    // Order.create.
    decrement: jest.fn(),
  },
  User: {
    findByPk: jest.fn(),
  },
  Coupon: {
    findByPk: jest.fn(),
  },
  // Frete e resolvido no servidor a partir do metodo de entrega.
  ShippingMethod: {
    findOne: jest.fn(),
  },
  // Limite de frete gratis. Sem linha configurada nao ha frete gratis — os
  // testes que nao se importam com isso resolvem null no beforeEach.
  ShippingSetting: {
    findOne: jest.fn(),
  },
  // Toda venda passou a registrar a baixa no livro de movimentacao.
  StockMovement: {
    create: jest.fn(),
  },
  sequelize: {
    transaction: jest.fn(),
  },
}));

jest.mock('../../services/OrderService', () => ({
  restoreOrderInventory: jest.fn().mockResolvedValue(),
}));

jest.mock('../../services/EmailService', () => ({
  sendOrderConfirmation: jest.fn().mockResolvedValue({}),
}));

jest.mock('../../config/database', () => ({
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

      const sequelize = require('../../config/database').sequelize;
      sequelize.transaction.mockResolvedValue(mockTransaction);

      const mockProduct = {
        id: 1,
        name: 'Furadeira',
        price: 299.90,
        stock: 10,
        active: true,
        save: jest.fn(),
      };

      Product.findByPk.mockResolvedValue(mockProduct);
      // [affectedRows] — 1 linha atualizada = estoque decrementado com sucesso
      Product.decrement.mockResolvedValue([1]);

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

      const sequelize = require('../../config/database').sequelize;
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

      const sequelize = require('../../config/database').sequelize;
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

      const sequelize = require('../../config/database').sequelize;
      sequelize.transaction.mockResolvedValue(mockTransaction);

      const mockProduct = {
        id: 1,
        name: 'Furadeira',
        price: 299.90,
        stock: 2,
        active: true,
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
          // A mensagem do controller e em portugues.
          message: expect.stringContaining('Estoque insuficiente'),
        })
      );
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('ignora shippingCost enviado pelo cliente e usa o preço do método de entrega', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };
      require('../../config/database').sequelize.transaction.mockResolvedValue(mockTransaction);

      Product.findByPk.mockResolvedValue({
        id: 1, name: 'Furadeira', price: 100, stock: 10, active: true, save: jest.fn(),
      });
      Product.decrement.mockResolvedValue([1]);
      ShippingMethod.findOne.mockResolvedValue({ id: 7, name: 'Expresso', price: '35.00' });
      ShippingSetting.findOne.mockResolvedValue(null); // sem limite de frete grátis
      Order.create.mockResolvedValue({ id: 1, orderNumber: 'ORD-1' });
      OrderItem.create.mockResolvedValue({});
      Order.findByPk.mockResolvedValue({ id: 1 });

      const req = {
        body: {
          items: [{ productId: 1, quantity: 2 }],
          shippingAddress: '123 Main St',
          shippingMethod: '7',
          shippingCost: -99999, // tentativa de manipulação de preço
        },
        user: { id: 1 },
      };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await OrderController.createOrder(req, res);

      // 2 x 100 (itens) + 35 (frete real do método), NÃO 200 - 99999.
      expect(Order.create).toHaveBeenCalledWith(
        expect.objectContaining({ subtotal: 200, shippingCost: 35, totalPrice: 235 }),
        expect.anything()
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });

    it('zera o frete quando o subtotal atinge o limite de frete grátis', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };
      require('../../config/database').sequelize.transaction.mockResolvedValue(mockTransaction);

      Product.findByPk.mockResolvedValue({
        id: 1, name: 'Furadeira', price: 100, stock: 10, active: true, save: jest.fn(),
      });
      Product.decrement.mockResolvedValue([1]);
      ShippingMethod.findOne.mockResolvedValue({ id: 7, name: 'Expresso', price: '35.00' });
      ShippingSetting.findOne.mockResolvedValue({ key: 'free_shipping_threshold', value: '150.00' });
      Order.create.mockResolvedValue({ id: 1, orderNumber: 'ORD-1' });
      OrderItem.create.mockResolvedValue({});
      Order.findByPk.mockResolvedValue({ id: 1 });

      const req = {
        body: {
          items: [{ productId: 1, quantity: 2 }], // subtotal 200 >= 150
          shippingAddress: '123 Main St',
          shippingMethod: '7',
        },
        user: { id: 1 },
      };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await OrderController.createOrder(req, res);

      // O limite existia so no preview publico; o pedido cobrava frete assim
      // mesmo enquanto a loja anunciava frete gratis.
      expect(Order.create).toHaveBeenCalledWith(
        expect.objectContaining({ subtotal: 200, shippingCost: 0, totalPrice: 200 }),
        expect.anything()
      );
      expect(res.status).toHaveBeenCalledWith(201);
    });

    it('mantém o frete quando não há limite de frete grátis configurado', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };
      require('../../config/database').sequelize.transaction.mockResolvedValue(mockTransaction);

      Product.findByPk.mockResolvedValue({
        id: 1, name: 'Furadeira', price: 1000, stock: 10, active: true, save: jest.fn(),
      });
      Product.decrement.mockResolvedValue([1]);
      ShippingMethod.findOne.mockResolvedValue({ id: 7, name: 'Expresso', price: '35.00' });
      // Linha ausente = limite nao definido. NAO pode existir default implicito:
      // o antigo `|| '299'` ligava uma regra comercial que ninguem escolheu.
      ShippingSetting.findOne.mockResolvedValue(null);
      Order.create.mockResolvedValue({ id: 1, orderNumber: 'ORD-1' });
      OrderItem.create.mockResolvedValue({});
      Order.findByPk.mockResolvedValue({ id: 1 });

      const req = {
        body: {
          items: [{ productId: 1, quantity: 1 }], // 1000, bem acima de qualquer default
          shippingAddress: '123 Main St',
          shippingMethod: '7',
        },
        user: { id: 1 },
      };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await OrderController.createOrder(req, res);

      expect(Order.create).toHaveBeenCalledWith(
        expect.objectContaining({ shippingCost: 35, totalPrice: 1035 }),
        expect.anything()
      );
    });

    it('arredonda ao centavo em vez de acumular erro de ponto flutuante', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };
      require('../../config/database').sequelize.transaction.mockResolvedValue(mockTransaction);

      // DECIMAL chega como string do MySQL; 19.99 x 3 em float da 59.96999...
      Product.findByPk.mockResolvedValue({
        id: 1, name: 'Parafuso', price: '19.99', stock: 100, active: true, save: jest.fn(),
      });
      Product.decrement.mockResolvedValue([1]);
      ShippingSetting.findOne.mockResolvedValue(null);
      Order.create.mockResolvedValue({ id: 1, orderNumber: 'ORD-1' });
      OrderItem.create.mockResolvedValue({});
      Order.findByPk.mockResolvedValue({ id: 1 });

      const req = {
        body: {
          items: [{ productId: 1, quantity: 3 }],
          shippingAddress: '123 Main St',
          shippingMethod: 'pickup',
        },
        user: { id: 1 },
      };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await OrderController.createOrder(req, res);

      expect(Order.create).toHaveBeenCalledWith(
        expect.objectContaining({ subtotal: 59.97, totalPrice: 59.97 }),
        expect.anything()
      );
      expect(OrderItem.create).toHaveBeenCalledWith(
        expect.objectContaining({ price: 19.99, subtotal: 59.97 }),
        expect.anything()
      );
    });

    it('registra a baixa da venda no livro de movimentação de estoque', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };
      require('../../config/database').sequelize.transaction.mockResolvedValue(mockTransaction);

      Product.findByPk.mockResolvedValue({
        id: 1, name: 'Furadeira', price: 100, stock: 10, active: true, save: jest.fn(),
      });
      Product.decrement.mockResolvedValue([1]);
      ShippingSetting.findOne.mockResolvedValue(null);
      Order.create.mockResolvedValue({ id: 1, orderNumber: 'ORD-1' });
      OrderItem.create.mockResolvedValue({});
      Order.findByPk.mockResolvedValue({ id: 1 });

      const req = {
        body: {
          items: [{ productId: 1, quantity: 2 }],
          shippingAddress: '123 Main St',
          shippingMethod: 'pickup',
        },
        user: { id: 42 },
      };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await OrderController.createOrder(req, res);

      // Antes so os ajustes manuais do admin entravam no livro: as vendas — a
      // maior parte da saida de estoque — eram invisiveis no relatorio.
      expect(StockMovement.create).toHaveBeenCalledWith(
        expect.objectContaining({
          productId: 1,
          type: 'out',
          quantity: 2,
          userId: 42,
          reason: expect.stringContaining('Venda'),
        }),
        expect.anything()
      );
    });

    it('rejeita método de entrega inexistente', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };
      require('../../config/database').sequelize.transaction.mockResolvedValue(mockTransaction);

      Product.findByPk.mockResolvedValue({
        id: 1, name: 'Furadeira', price: 100, stock: 10, active: true, save: jest.fn(),
      });
      Product.decrement.mockResolvedValue([1]);
      ShippingMethod.findOne.mockResolvedValue(null); // método inativo/inexistente

      const req = {
        body: {
          items: [{ productId: 1, quantity: 1 }],
          shippingAddress: '123 Main St',
          shippingMethod: '999',
        },
        user: { id: 1 },
      };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await OrderController.createOrder(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(Order.create).not.toHaveBeenCalled();
      expect(mockTransaction.rollback).toHaveBeenCalled();
    });

    it('aceita retirada na loja sem cobrar frete', async () => {
      const mockTransaction = {
        commit: jest.fn(),
        rollback: jest.fn(),
        LOCK: { UPDATE: 'FOR UPDATE' },
      };
      require('../../config/database').sequelize.transaction.mockResolvedValue(mockTransaction);

      Product.findByPk.mockResolvedValue({
        id: 1, name: 'Furadeira', price: 50, stock: 10, active: true, save: jest.fn(),
      });
      Product.decrement.mockResolvedValue([1]);
      Order.create.mockResolvedValue({ id: 1, orderNumber: 'ORD-1' });
      OrderItem.create.mockResolvedValue({});
      Order.findByPk.mockResolvedValue({ id: 1 });

      const req = {
        body: {
          items: [{ productId: 1, quantity: 1 }],
          shippingAddress: 'Retirada na loja',
          shippingMethod: 'pickup',
        },
        user: { id: 1 },
      };
      const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

      await OrderController.createOrder(req, res);

      expect(ShippingMethod.findOne).not.toHaveBeenCalled();
      expect(Order.create).toHaveBeenCalledWith(
        expect.objectContaining({ shippingCost: 0, shippingMethod: 'pickup', totalPrice: 50 }),
        expect.anything()
      );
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

  describe('dados que o cliente ve do proprio pedido', () => {
    const mockRes = () => {
      const res = {};
      res.status = jest.fn(() => res);
      res.json = jest.fn(() => res);
      return res;
    };
    const pedido = (extra = {}) => {
      const dados = { id: 9, userId: 1, status: 'pending', paymentStatus: 'pending', notes: 'cliente ligou bravo', ...extra };
      return { ...dados, toJSON: () => ({ ...dados }) };
    };

    it('GET /orders/:id esconde as notas internas do cliente', async () => {
      Order.findByPk.mockResolvedValue(pedido());
      const res = mockRes();
      await OrderController.getOrderById({ params: { id: 9 }, user: { id: 1, role: 'customer' } }, res);
      expect(res.json.mock.calls[0][0]).not.toHaveProperty('notes');
      expect(res.json.mock.calls[0][0]).toMatchObject({ id: 9 });
    });

    it('o admin continua vendo as notas', async () => {
      Order.findByPk.mockResolvedValue(pedido());
      const res = mockRes();
      await OrderController.getOrderById({ params: { id: 9 }, user: { id: 2, role: 'admin' } }, res);
      expect(res.json.mock.calls[0][0].notes).toBe('cliente ligou bravo');
    });

    it('GET /orders/my-orders tira as notas e filtra por status valido', async () => {
      Order.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
      await OrderController.getMyOrders({ user: { id: 1 }, query: { status: 'shipped' } }, mockRes());
      expect(Order.findAndCountAll).toHaveBeenCalledWith(expect.objectContaining({
        where: { userId: 1, status: 'shipped' },
        attributes: { exclude: ['notes'] },
        distinct: true,
      }));

      await OrderController.getMyOrders({ user: { id: 1 }, query: { status: 'qualquer' } }, mockRes());
      expect(Order.findAndCountAll.mock.calls[1][0].where).toEqual({ userId: 1 });
    });

    it('cliente nao cancela pedido ja pago (o estorno passa pela loja)', async () => {
      const transaction = { commit: jest.fn(), rollback: jest.fn(), LOCK: { UPDATE: 'UPDATE' } };
      require('../../config/database').sequelize.transaction.mockResolvedValue(transaction);
      Order.findByPk.mockResolvedValue(pedido({ paymentStatus: 'completed', OrderItems: [] }));
      const res = mockRes();

      await OrderController.cancelOrder({ params: { id: 9 }, user: { id: 1, role: 'customer' } }, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json.mock.calls[0][0].message).toMatch(/estorno/);
      expect(transaction.rollback).toHaveBeenCalled();
    });
  });

  describe('PUT /orders/:id/status (admin)', () => {
    const { restoreOrderInventory } = require('../../services/OrderService');
    const mockRes = () => { const r = {}; r.status = jest.fn(() => r); r.json = jest.fn(() => r); return r; };
    const pedido = (status) => ({ id: 5, orderNumber: 'FS-5', status, OrderItems: [], User: null, save: jest.fn().mockResolvedValue() });

    it('cancelar pela loja devolve o estoque na mesma transacao', async () => {
      const transaction = { commit: jest.fn(), rollback: jest.fn() };
      require('../../config/database').sequelize.transaction.mockResolvedValue(transaction);
      const o = pedido('processing');
      Order.findByPk.mockResolvedValue(o);

      await OrderController.updateOrderStatus({ params: { id: 5 }, body: { status: 'cancelled' } }, mockRes());

      expect(restoreOrderInventory).toHaveBeenCalledWith(o, transaction, 'Cancelamento pela loja');
      expect(o.save).toHaveBeenCalledWith({ transaction });
      expect(transaction.commit).toHaveBeenCalled();
    });

    it('nao reabre pedido cancelado', async () => {
      const o = pedido('cancelled');
      Order.findByPk.mockResolvedValue(o);
      const res = mockRes();

      await OrderController.updateOrderStatus({ params: { id: 5 }, body: { status: 'processing' } }, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(o.save).not.toHaveBeenCalled();
      expect(restoreOrderInventory).not.toHaveBeenCalled();
    });

    it('aceita "pronto para retirada"', async () => {
      const o = pedido('processing');
      Order.findByPk.mockResolvedValue(o);
      await OrderController.updateOrderStatus({ params: { id: 5 }, body: { status: 'ready_for_pickup' } }, mockRes());
      expect(o.status).toBe('ready_for_pickup');
      expect(o.save).toHaveBeenCalled();
    });
  });

  describe('GET /orders (admin)', () => {
    it('filtra no servidor por status, pagamento e busca, e conta por status', async () => {
      Order.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
      Order.count.mockResolvedValue([{ status: 'pending', count: 3 }, { status: 'ready_for_pickup', count: 1 }]);
      const res = { json: jest.fn(), status: jest.fn().mockReturnThis() };

      await OrderController.getAllOrders({ query: { status: 'ready_for_pickup', paymentStatus: 'completed', q: 'maria' } }, res);

      const args = Order.findAndCountAll.mock.calls[0][0];
      expect(args.where.status).toBe('ready_for_pickup');
      expect(args.where.paymentStatus).toBe('completed');
      expect(args.distinct).toBe(true);
      expect(args.limit).toBe(20);
      const { Op } = require('sequelize');
      expect(args.where[Op.or]).toEqual(expect.arrayContaining([{ '$User.email$': { [Op.like]: '%maria%' } }]));
      expect(res.json.mock.calls[0][0].porStatus).toMatchObject({ pending: 3, ready_for_pickup: 1, shipped: 0 });
    });

    it('ignora status desconhecido em vez de devolver lista vazia', async () => {
      Order.findAndCountAll.mockResolvedValue({ count: 0, rows: [] });
      Order.count.mockResolvedValue([]);
      await OrderController.getAllOrders({ query: { status: 'xyz' } }, { json: jest.fn() });
      expect(Order.findAndCountAll.mock.calls[0][0].where).toEqual({});
    });

    it('should return all orders filtered by status', async () => {
      Order.count.mockResolvedValue([]);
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
