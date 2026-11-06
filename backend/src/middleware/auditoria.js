const { log } = require('../controllers/ActivityLogController');

/**
 * Registro das alterações feitas por administradores: quem, o quê (método +
 * caminho) e quando, com o IP. O corpo da requisição NÃO é gravado — senha,
 * CPF ou endereço que passem por ali não vão para o log.
 *
 * Global e no `finish` da resposta: o `req.user` só existe depois que o
 * authenticateToken da rota rodou, e só conta o que deu certo (status < 400).
 */
const METODOS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// Rotas de cliente: um admin comprando na loja não é ação administrativa.
// As de pedido que só o admin usa (situação, rastreio, pagamento) contam.
const DE_CLIENTE = /^\/api\/(orders|cart|payments|favorites|addresses|coupons\/validate|users\/(login|logout|change-password|profile|me))(\/|$)/;
const DE_ADMIN_EM_PEDIDOS = /^\/api\/orders\/\d+\/(status|tracking|payment-status)$/;

const deveRegistrar = (metodo, caminho) => METODOS.has(metodo)
  && (!DE_CLIENTE.test(caminho) || DE_ADMIN_EM_PEDIDOS.test(caminho));

function auditoria(req, res, next) {
  if (!deveRegistrar(req.method, req.path)) return next();
  res.on('finish', () => {
    if (res.statusCode >= 400 || req.user?.role !== 'admin') return;
    const partes = req.path.replace(/^\/api\//, '').split('/').filter(Boolean);
    const id = partes.map((p) => Number(p)).find((n) => Number.isInteger(n) && n > 0) || null;
    log(req.user.id, `${req.method} ${req.path}`.slice(0, 100), partes[0] || null, id, null, req.ip);
  });
  next();
}

auditoria.deveRegistrar = deveRegistrar;
module.exports = auditoria;
