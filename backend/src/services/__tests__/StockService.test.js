jest.mock('../../models', () => ({
  Product: { findAll: jest.fn() },
  StoreSetting: { findOrCreate: jest.fn() },
  User: { findAll: jest.fn() },
}));
jest.mock('../EmailService', () => ({ sendLowStockAlert: jest.fn().mockResolvedValue({}) }));

const { enviarAlertaDiario, limiteDe } = require('../StockService');
const { Product, StoreSetting, User } = require('../../models');
const EmailService = require('../EmailService');

const registro = (value) => ({ value, update: jest.fn().mockResolvedValue() });
// 12:00 UTC = 9h em Brasília
const DEPOIS_DAS_8 = new Date('2026-10-21T12:00:00Z');

describe('StockService', () => {
  beforeEach(() => {
    Product.findAll.mockResolvedValue([{ name: 'Torneira', sku: 'T1', stock: 2, minStock: null }]);
    User.findAll.mockResolvedValue([{ email: 'dono@loja.com' }, { email: 'removido+x@invalido.local' }]);
  });

  it('sem mínimo definido, usa o padrão da loja', () => {
    expect(limiteDe({ minStock: null })).toBe(5);
    expect(limiteDe({ minStock: 20 })).toBe(20);
  });

  it('envia uma vez por dia, só aos admins reais, e marca o dia', async () => {
    const r = registro('2026-10-20');
    StoreSetting.findOrCreate.mockResolvedValue([r]);

    const res = await enviarAlertaDiario(DEPOIS_DAS_8);

    expect(res.enviado).toBe(true);
    expect(EmailService.sendLowStockAlert).toHaveBeenCalledWith(['dono@loja.com'], [{ nome: 'Torneira', sku: 'T1', estoque: 2, minimo: 5 }]);
    expect(r.update).toHaveBeenCalledWith({ value: '2026-10-21' });
  });

  it('não reenvia no mesmo dia nem antes das 8h', async () => {
    StoreSetting.findOrCreate.mockResolvedValue([registro('2026-10-21')]);
    expect((await enviarAlertaDiario(DEPOIS_DAS_8)).motivo).toBe('ja-enviado');
    expect((await enviarAlertaDiario(new Date('2026-10-21T09:00:00Z'))).motivo).toBe('cedo');
    expect(EmailService.sendLowStockAlert).not.toHaveBeenCalled();
  });

  it('nada a repor: não envia, mas marca o dia', async () => {
    const r = registro('');
    StoreSetting.findOrCreate.mockResolvedValue([r]);
    Product.findAll.mockResolvedValue([]);
    expect((await enviarAlertaDiario(DEPOIS_DAS_8)).motivo).toBe('nada-a-repor');
    expect(r.update).toHaveBeenCalled();
    expect(EmailService.sendLowStockAlert).not.toHaveBeenCalled();
  });
});
