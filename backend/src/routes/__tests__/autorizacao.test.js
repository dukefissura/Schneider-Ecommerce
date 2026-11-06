/*
 * Autorização de todas as rotas, lida dos próprios routers.
 *
 * Regra do projeto: rota administrativa tem authenticateToken + adminOnly
 * no servidor (o PrivateRoute do React não protege nada). Este teste lista
 * cada rota montada em server.js e falha quando:
 *  - uma rota com adminOnly não autentica antes;
 *  - aparece rota SEM adminOnly que não está nas listas abaixo. Rota nova
 *    pública ou de cliente entra aqui de propósito, com revisão.
 */
const path = require('path');

jest.mock('../../models', () => new Proxy({}, { get: () => ({}) }));
jest.mock('../../config/database', () => ({ sequelize: { define: () => ({}) } }));

const { authenticateToken, adminOnly } = require('../../middleware/auth');

const MONTAGENS = {
  '/api/auth': ['authRoutes'], '/api/users': ['userRoutes'], '/api/products': ['productRoutes', 'productImageRoutes'],
  '/api/categories': ['categoryRoutes'], '/api/orders': ['orderRoutes'], '/api/payments': ['paymentRoutes'],
  '/api/reports': ['reportRoutes'], '/api/admin': ['adminRoutes'], '/api/upload': ['uploadRoutes'],
  '/api/addresses': ['addressRoutes'], '/api/reviews': ['reviewRoutes'], '/api/favorites': ['favoriteRoutes'],
  '/api/coupons': ['couponRoutes'], '/api/notifications': ['notificationRoutes'], '/api/emails': ['emailRoutes'],
  '/api/whatsapp': ['whatsappRoutes'], '/api/shipping': ['shippingRoutes'], '/api/store-settings': ['storeSettingRoutes'],
  '/api/banners': ['bannerRoutes'], '/api/activity-logs': ['activityLogRoutes'], '/api/stock': ['stockRoutes'],
  '/api/cart': ['cartRoutes'], '/api/avisos': ['avisoRoutes'],
};

// Sem login. Escritas aqui têm proteção própria: limite de taxa, assinatura
// do webhook, token de uso único.
const PUBLICAS = [
  'GET /api/auth/google', 'GET /api/auth/google/callback', 'GET /api/auth/facebook', 'GET /api/auth/facebook/callback',
  'POST /api/auth/exchange', 'POST /api/users/register', 'POST /api/users/login', 'GET /api/users/verify-email',
  'POST /api/users/forgot-password', 'POST /api/users/reset-password',
  'GET /api/products/', 'GET /api/products/suggest', 'GET /api/products/:id', 'POST /api/products/:id/aviso',
  'GET /api/products/:productId/images', 'GET /api/categories/', 'GET /api/categories/:id',
  'POST /api/payments/webhook', 'GET /api/reviews/product/:productId', 'GET /api/reviews/product/:productId/stats',
  'GET /api/whatsapp/webhook', 'POST /api/whatsapp/webhook', 'POST /api/shipping/calculate', 'POST /api/shipping/quote',
  'GET /api/shipping/cep/:cep', 'GET /api/shipping/methods', 'GET /api/store-settings/', 'GET /api/banners/',
  'POST /api/cart/preview', 'DELETE /api/avisos/:token',
];

// Cliente logado: o controller filtra pelo userId do token.
const DE_CLIENTE = [
  'GET /api/users/profile', 'PUT /api/users/profile', 'POST /api/users/change-password', 'POST /api/users/logout', 'DELETE /api/users/me',
  'POST /api/orders/', 'GET /api/orders/my-orders', 'GET /api/orders/:id', 'PUT /api/orders/:id/cancel',
  'POST /api/payments/create-preference', 'POST /api/payments/create-pix', 'GET /api/payments/status/:paymentId',
  'POST /api/addresses/', 'GET /api/addresses/', 'GET /api/addresses/:id', 'PUT /api/addresses/:id', 'DELETE /api/addresses/:id', 'PATCH /api/addresses/:id/set-default',
  'POST /api/reviews/', 'PUT /api/reviews/:id', 'DELETE /api/reviews/:id', 'POST /api/reviews/:id/helpful',
  'POST /api/favorites/', 'DELETE /api/favorites/:productId', 'GET /api/favorites/', 'GET /api/favorites/:productId/check',
  'POST /api/coupons/validate', 'GET /api/notifications/', 'GET /api/notifications/unread-count',
  'PATCH /api/notifications/:id/read', 'PATCH /api/notifications/mark-all-read', 'DELETE /api/notifications/:id',
  'GET /api/cart/', 'PUT /api/cart/',
];

function rotas() {
  const lista = [];
  for (const [base, arquivos] of Object.entries(MONTAGENS)) {
    for (const arquivo of arquivos) {
      const router = require(path.join('..', arquivo));
      const doRouter = [];
      for (const camada of router.stack) {
        if (!camada.route) { doRouter.push(camada.handle); continue; }
        const cadeia = [...doRouter, ...camada.route.stack.map((s) => s.handle)];
        for (const metodo of Object.keys(camada.route.methods)) {
          lista.push({ rota: `${metodo.toUpperCase()} ${base}${camada.route.path}`, cadeia });
        }
      }
    }
  }
  return lista;
}

describe('autorização das rotas', () => {
  const todas = rotas();

  it('rota de admin autentica antes de checar o papel', () => {
    const erradas = todas
      .filter(({ cadeia }) => cadeia.includes(adminOnly))
      .filter(({ cadeia }) => !cadeia.includes(authenticateToken) || cadeia.indexOf(authenticateToken) > cadeia.indexOf(adminOnly))
      .map((r) => r.rota);
    expect(erradas).toEqual([]);
  });

  it('toda rota sem adminOnly está declarada como pública ou de cliente', () => {
    const semAdmin = todas.filter(({ cadeia }) => !cadeia.includes(adminOnly));
    const naoDeclaradas = semAdmin.map((r) => r.rota).filter((r) => !PUBLICAS.includes(r) && !DE_CLIENTE.includes(r));
    expect(naoDeclaradas).toEqual([]);
  });

  it('rota de cliente exige login', () => {
    const semLogin = todas.filter(({ rota, cadeia }) => DE_CLIENTE.includes(rota) && !cadeia.includes(authenticateToken)).map((r) => r.rota);
    expect(semLogin).toEqual([]);
  });

  it('as listas não guardam rota que não existe mais', () => {
    const existentes = new Set(todas.map((r) => r.rota));
    expect([...PUBLICAS, ...DE_CLIENTE].filter((r) => !existentes.has(r))).toEqual([]);
  });
});
