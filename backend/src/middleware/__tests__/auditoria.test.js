const { EventEmitter } = require('events');

jest.mock('../../controllers/ActivityLogController', () => ({ log: jest.fn() }));
const { log } = require('../../controllers/ActivityLogController');
const auditoria = require('../auditoria');

const executar = ({ method, path, user, status = 200 }) => {
  const res = new EventEmitter();
  res.statusCode = status;
  const req = { method, path, user, ip: '1.2.3.4' };
  const next = jest.fn();
  auditoria(req, res, next);
  res.emit('finish');
  return next;
};

beforeEach(() => jest.clearAllMocks());

describe('auditoria de admin', () => {
  it('registra alteração de admin sem o corpo da requisição', () => {
    executar({ method: 'PUT', path: '/api/products/12', user: { id: 1, role: 'admin' } });
    expect(log).toHaveBeenCalledWith(1, 'PUT /api/products/12', 'products', 12, null, '1.2.3.4');
  });

  it('não registra leitura, falha, cliente comum nem compra do próprio admin', () => {
    executar({ method: 'GET', path: '/api/products', user: { id: 1, role: 'admin' } });
    executar({ method: 'PUT', path: '/api/products/12', user: { id: 1, role: 'admin' }, status: 400 });
    executar({ method: 'POST', path: '/api/reviews', user: { id: 2, role: 'customer' } });
    executar({ method: 'PUT', path: '/api/cart', user: { id: 1, role: 'admin' } });
    expect(log).not.toHaveBeenCalled();
  });

  it('mudança de situação de pedido pelo admin conta', () => {
    expect(auditoria.deveRegistrar('PUT', '/api/orders/5/status')).toBe(true);
    expect(auditoria.deveRegistrar('POST', '/api/orders')).toBe(false);
  });
});
