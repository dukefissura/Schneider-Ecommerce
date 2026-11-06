const jwt = require('jsonwebtoken');

jest.mock('../../models', () => ({
  RevokedToken: { findByPk: jest.fn() },
  User: { findByPk: jest.fn() },
}));
const { RevokedToken, User } = require('../../models');
const { authenticateToken, adminOnly, optionalAuth } = require('../auth');

const SEGREDO = 'segredo-de-teste-com-mais-de-32-caracteres';
const resposta = () => ({ status: jest.fn().mockReturnThis(), json: jest.fn() });
const pedido = (token) => ({ headers: token ? { authorization: `Bearer ${token}` } : {} });
const assinar = (dados, opcoes = {}) => jwt.sign(dados, SEGREDO, { expiresIn: '2h', ...opcoes });

beforeAll(() => { process.env.JWT_SECRET = SEGREDO; });
beforeEach(() => {
  jest.clearAllMocks();
  RevokedToken.findByPk.mockResolvedValue(null);
  User.findByPk.mockResolvedValue({ passwordChangedAt: null });
});

describe('authenticateToken', () => {
  it('sem token: 401', async () => {
    const res = resposta(); const next = jest.fn();
    await authenticateToken(pedido(), res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('assinatura errada ou expirado: 403', async () => {
    for (const token of [jwt.sign({ id: 1 }, 'outro-segredo'), assinar({ id: 1 }, { expiresIn: -10 })]) {
      const res = resposta();
      await authenticateToken(pedido(token), res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(403);
    }
  });

  it('revogado no logout: 401 TOKEN_REVOKED', async () => {
    RevokedToken.findByPk.mockResolvedValue({ jti: 'x' });
    const res = resposta();
    await authenticateToken(pedido(assinar({ id: 1 }, { jwtid: 'x' })), res, jest.fn());
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'TOKEN_REVOKED' }));
  });

  it('emitido antes da troca de senha: 401 PASSWORD_CHANGED', async () => {
    User.findByPk.mockResolvedValue({ passwordChangedAt: new Date(Date.now() + 60000) });
    const res = resposta();
    await authenticateToken(pedido(assinar({ id: 1 })), res, jest.fn());
    expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ code: 'PASSWORD_CHANGED' }));
  });

  it('banco fora: 503 (falha fechada, sem derrubar a sessão)', async () => {
    User.findByPk.mockRejectedValue(new Error('db'));
    const res = resposta(); const next = jest.fn();
    await authenticateToken(pedido(assinar({ id: 1 })), res, next);
    expect(res.status).toHaveBeenCalledWith(503);
    expect(next).not.toHaveBeenCalled();
  });

  it('válido: segue com req.user', async () => {
    const req = pedido(assinar({ id: 7, role: 'customer' })); const next = jest.fn();
    await authenticateToken(req, resposta(), next);
    expect(next).toHaveBeenCalled();
    expect(req.user).toMatchObject({ id: 7, role: 'customer' });
  });
});

describe('adminOnly', () => {
  it('cliente: 403; admin: segue', () => {
    const res = resposta(); const next = jest.fn();
    adminOnly({ user: { role: 'customer' } }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    adminOnly({ user: { role: 'admin' } }, resposta(), next);
    expect(next).toHaveBeenCalledTimes(1);
  });
});

describe('optionalAuth', () => {
  it('token revogado vira visitante, não sessão', async () => {
    RevokedToken.findByPk.mockResolvedValue({ jti: 'x' });
    const req = pedido(assinar({ id: 1, role: 'admin' }, { jwtid: 'x' })); const next = jest.fn();
    await optionalAuth(req, resposta(), next);
    expect(next).toHaveBeenCalled();
    expect(req.user).toBeUndefined();
  });
});
