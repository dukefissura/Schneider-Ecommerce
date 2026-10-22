const CouponController = require('../CouponController');
const { Coupon, Product } = require('../../models');
const { descontoDoCupom } = require('../../services/CouponService');

jest.mock('../../models', () => ({
  Coupon: { findOne: jest.fn() },
  Product: { findAll: jest.fn() },
  ShippingMethod: { findAll: jest.fn() },
  ShippingSetting: { findOne: jest.fn() },
  sequelize: {},
}));

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

const cupom = (extra = {}) => ({
  id: 7,
  code: 'OBRA10',
  isActive: true,
  validFrom: new Date(Date.now() - 86400000),
  validUntil: new Date(Date.now() + 86400000),
  maxUses: null,
  currentUses: 0,
  minOrderValue: '0.00',
  discountType: 'percentage',
  discountValue: '10.00',
  ...extra,
});

beforeEach(() => jest.clearAllMocks());

describe('descontoDoCupom', () => {
  it('arredonda o percentual ao centavo, como o pedido cobra', () => {
    expect(descontoDoCupom({ discountType: 'percentage', discountValue: '10.00' }, 123.45)).toBe(12.35);
  });

  it('valor fixo vem do DECIMAL (string) e nunca passa do subtotal', () => {
    expect(descontoDoCupom({ discountType: 'fixed', discountValue: '20.00' }, 50)).toBe(20);
    expect(descontoDoCupom({ discountType: 'fixed', discountValue: '80.00' }, 50)).toBe(50);
  });
});

describe('CouponController.validateCoupon', () => {
  it('calcula sobre o subtotal do catalogo quando recebe os itens, ignorando o total do navegador', async () => {
    Coupon.findOne.mockResolvedValue(cupom());
    Product.findAll.mockResolvedValue([{ id: 1, price: '123.45' }]);
    const res = mockRes();

    await CouponController.validateCoupon({ body: { code: 'obra10', orderTotal: 99999, items: [{ productId: 1, quantity: 1 }] } }, res);

    expect(res.status).not.toHaveBeenCalled();
    expect(res.json.mock.calls[0][0].coupon).toMatchObject({ discount: 12.35, subtotal: 123.45 });
  });

  it('recusa abaixo do pedido minimo com o valor em reais', async () => {
    Coupon.findOne.mockResolvedValue(cupom({ minOrderValue: '200.00' }));
    Product.findAll.mockResolvedValue([{ id: 1, price: '50.00' }]);
    const res = mockRes();

    await CouponController.validateCoupon({ body: { code: 'OBRA10', items: [{ productId: 1, quantity: 2 }] } }, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json.mock.calls[0][0].message).toMatch(/R\$\s200,00/);
  });
});

describe('CouponController.getCoupons (admin)', () => {
  it('sem filtro lista todos, inclusive inativos e vencidos', async () => {
    Coupon.findAndCountAll = jest.fn().mockResolvedValue({ count: 0, rows: [] });
    const res = mockRes();
    await CouponController.getCoupons({ query: {} }, res);
    expect(Coupon.findAndCountAll.mock.calls[0][0].where).toEqual({});
    expect(Coupon.findAndCountAll.mock.calls[0][0].limit).toBe(50);
  });

  it('filtra inativos', async () => {
    Coupon.findAndCountAll = jest.fn().mockResolvedValue({ count: 0, rows: [] });
    await CouponController.getCoupons({ query: { situacao: 'inativos' } }, mockRes());
    expect(Coupon.findAndCountAll.mock.calls[0][0].where).toEqual({ isActive: false });
  });
});
