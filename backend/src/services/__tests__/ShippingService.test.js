const { Product, ShippingMethod, ShippingSetting } = require('../../models');
const ShippingService = require('../ShippingService');

jest.mock('../../models', () => ({
  Product: { findAll: jest.fn() },
  ShippingMethod: { findAll: jest.fn() },
  ShippingSetting: { findOne: jest.fn() },
}));

beforeEach(() => jest.clearAllMocks());

describe('ShippingService', () => {
  describe('custoDoMetodo', () => {
    const expresso = { id: 7, name: 'Expresso', price: '35.00' };

    it('cobra o preço do método sem limite de frete grátis', () => {
      expect(ShippingService.custoDoMetodo(expresso, 500, null)).toEqual({ cost: 35, free: false, label: 'Expresso' });
    });

    it('zera o frete quando o subtotal alcança o limite', () => {
      expect(ShippingService.custoDoMetodo(expresso, 150, 150)).toMatchObject({ cost: 0, free: true });
    });

    it('preço inválido no banco vira zero, nunca NaN', () => {
      expect(ShippingService.custoDoMetodo({ name: 'X', price: 'abc' }, 10, null).cost).toBe(0);
    });
  });

  describe('subtotalDoCatalogo', () => {
    it('usa o preço do banco (DECIMAL chega como string) e ignora produto inativo', async () => {
      Product.findAll.mockResolvedValue([{ id: 1, price: '10.10' }]);
      const total = await ShippingService.subtotalDoCatalogo([
        { productId: 1, quantity: 3, price: 0.01 },
        { productId: 2, quantity: 1 },
      ]);
      expect(total).toBe(30.3);
    });
  });

  describe('cotar', () => {
    it('lista retirada grátis primeiro e aplica o limite como o pedido aplica', async () => {
      Product.findAll.mockResolvedValue([{ id: 1, price: '60.00' }]);
      ShippingSetting.findOne.mockResolvedValue({ value: '100.00' });
      ShippingMethod.findAll.mockResolvedValue([
        { id: 3, name: 'Padrão', price: '15.00', estimatedDays: '7-10 dias úteis' },
      ]);

      const r = await ShippingService.cotar([{ productId: 1, quantity: 1 }]);

      expect(r.options[0]).toMatchObject({ id: 'pickup', cost: 0 });
      expect(r.options[1]).toMatchObject({ id: 3, cost: 15, free: false });
      expect(r.missingForFreeShipping).toBe(40);

      const acima = await ShippingService.cotar([{ productId: 1, quantity: 2 }]);
      expect(acima.options[1]).toMatchObject({ cost: 0, free: true });
      expect(acima.missingForFreeShipping).toBeNull();
    });

    it('sem limite configurado não anuncia frete grátis', async () => {
      Product.findAll.mockResolvedValue([]);
      ShippingSetting.findOne.mockResolvedValue(null);
      ShippingMethod.findAll.mockResolvedValue([]);
      const r = await ShippingService.cotar([]);
      expect(r.freeShippingThreshold).toBeNull();
      expect(r.missingForFreeShipping).toBeNull();
    });
  });
});
