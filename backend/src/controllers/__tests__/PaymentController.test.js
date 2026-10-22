// O cliente do MP nasce no carregamento do controller; o `get` compartilhado
// deixa cada teste dizer o que o Mercado Pago responde.
const mockMpGet = jest.fn();
jest.mock('mercadopago', () => ({
  MercadoPagoConfig: jest.fn(),
  Payment: jest.fn(() => ({ get: mockMpGet, create: jest.fn() })),
  Preference: jest.fn(() => ({ create: jest.fn() })),
}));
jest.mock('../../models', () => ({
  Order: { findByPk: jest.fn() },
  OrderItem: { findAll: jest.fn() },
  Product: {},
  User: {},
  StoreSetting: { findOne: jest.fn() },
}));
jest.mock('../../services/EmailService', () => ({ sendOrderConfirmation: jest.fn().mockResolvedValue({}) }));

const PaymentController = require('../PaymentController');

const pedido = (extra = {}) => ({
  id: 7, totalPrice: '100.00', amountCharged: '95.00', paymentStatus: 'pending', status: 'pending', paymentMethod: 'pix',
  save: jest.fn().mockResolvedValue(), ...extra,
});

describe('confirmarPagamento', () => {
  const confirmar = PaymentController._confirmarPagamento;

  it('marca pago com o valor certo e grava a forma informada pelo Mercado Pago', async () => {
    const o = pedido();
    const ok = await confirmar(o, { id: 55, transaction_amount: 95, currency_id: 'BRL', payment_type_id: 'credit_card', payment_method_id: 'visa' });
    expect(ok).toBe(true);
    expect(o).toMatchObject({ paymentStatus: 'completed', status: 'processing', paymentMethod: 'credit_card', mercadoPagoId: '55' });
  });

  it('nao marca pago quando o valor diverge (a consulta de status tambem passa por aqui)', async () => {
    const o = pedido();
    const ok = await confirmar(o, { id: 55, transaction_amount: 10, currency_id: 'BRL', payment_method_id: 'pix' });
    expect(ok).toBe(false);
    expect(o.paymentStatus).toBe('pending');
    expect(o.save).not.toHaveBeenCalled();
  });

  it('pedido ja pago nao e processado de novo', async () => {
    const o = pedido({ paymentStatus: 'completed' });
    expect(await confirmar(o, { id: 1, transaction_amount: 95 })).toBe(false);
    expect(o.save).not.toHaveBeenCalled();
  });
});

describe('formaDePagamento', () => {
  const forma = PaymentController._formaDePagamento;
  it('traduz o que o Mercado Pago informa', () => {
    expect(forma({ payment_method_id: 'pix', payment_type_id: 'bank_transfer' })).toBe('pix');
    expect(forma({ payment_type_id: 'ticket' })).toBe('boleto');
    expect(forma({ payment_type_id: 'debit_card' })).toBe('debit_card');
  });
});

describe('handleWebhook — assinatura do Mercado Pago', () => {
  const crypto = require('crypto');
  const { Order } = require('../../models');
  const SEGREDO = 'segredo-do-webhook';
  const ambiente = { ...process.env };
  const resposta = () => ({ sendStatus: jest.fn() });
  const assinatura = (id, reqId, ts, segredo = SEGREDO) =>
    `ts=${ts},v1=${crypto.createHmac('sha256', segredo).update(`id:${id};request-id:${reqId};ts:${ts};`).digest('hex')}`;
  const chamada = (headers) => ({ headers, query: {}, body: { type: 'payment', data: { id: '123' } } });

  afterEach(() => { process.env = { ...ambiente }; });

  it('sem segredo configurado em produção: recusa', async () => {
    delete process.env.MERCADOPAGO_WEBHOOK_SECRET;
    process.env.NODE_ENV = 'production';
    const res = resposta();
    await PaymentController.handleWebhook(chamada({}), res);
    expect(res.sendStatus).toHaveBeenCalledWith(401);
  });

  it('assinatura ausente ou de outro segredo: recusa sem tocar no pedido', async () => {
    process.env.MERCADOPAGO_WEBHOOK_SECRET = SEGREDO;
    for (const headers of [{}, { 'x-request-id': 'r1', 'x-signature': assinatura('123', 'r1', '1700', 'outro') }]) {
      const res = resposta();
      await PaymentController.handleWebhook(chamada(headers), res);
      expect(res.sendStatus).toHaveBeenCalledWith(401);
    }
    expect(Order.findByPk).not.toHaveBeenCalled();
  });

  it('assinatura certa: consulta o pagamento no Mercado Pago (não confia no corpo)', async () => {
    process.env.MERCADOPAGO_WEBHOOK_SECRET = SEGREDO;
    mockMpGet.mockResolvedValue({ status: 'pending', external_reference: '7' });
    Order.findByPk.mockResolvedValue(null);
    const res = resposta();
    await PaymentController.handleWebhook(chamada({ 'x-request-id': 'r1', 'x-signature': assinatura('123', 'r1', '1700') }), res);
    expect(mockMpGet).toHaveBeenCalledWith({ id: '123' });
    expect(res.sendStatus).toHaveBeenCalledWith(200);
  });
});
