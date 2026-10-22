const StoreSettingController = require('../StoreSettingController');
const { StoreSetting } = require('../../models');

jest.mock('../../models', () => ({
  StoreSetting: { upsert: jest.fn(), findAll: jest.fn(), findOrCreate: jest.fn() },
}));

const mockRes = () => {
  const res = {};
  res.status = jest.fn(() => res);
  res.json = jest.fn(() => res);
  return res;
};

beforeEach(() => jest.clearAllMocks());

describe('StoreSettingController.updateSettings', () => {
  it('recusa desconto no PIX fora de 0–50% sem gravar nada', async () => {
    const res = mockRes();
    await StoreSettingController.updateSettings({ body: { store_name: 'X', pixDiscount: '120' } }, res);
    expect(res.status).toHaveBeenCalledWith(400);
    expect(StoreSetting.upsert).not.toHaveBeenCalled();
  });

  it('normaliza vírgula e grava o número', async () => {
    const res = mockRes();
    await StoreSettingController.updateSettings({ body: { pixDiscount: '7,5', installmentDivider: '80' } }, res);
    expect(StoreSetting.upsert).toHaveBeenCalledWith({ key: 'pixDiscount', value: '7.5' });
    expect(StoreSetting.upsert).toHaveBeenCalledWith({ key: 'installmentDivider', value: '80' });
  });

  it('ignora chaves fora da lista, como o antigo modo manutenção', async () => {
    const res = mockRes();
    await StoreSettingController.updateSettings({ body: { maintenance_mode: 'true', segredo: 'x' } }, res);
    expect(StoreSetting.upsert).not.toHaveBeenCalled();
  });
});
