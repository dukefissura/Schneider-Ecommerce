const { randomUUID } = require('node:crypto');
const logger = require('../utils/logger');

const ID_VALIDO = /^[\w-]{8,64}$/;

/**
 * Dá um id a cada requisição (`X-Request-Id`, aceito do proxy quando vem
 * bem formado) e o deixa disponível para todo log feito durante ela: um erro
 * no meio do checkout aparece amarrado à linha da requisição que o causou.
 *
 * Ao terminar, registra método, rota, status e tempo — da API só, sem a
 * query string (pode carregar busca do cliente) e sem o healthcheck, que o
 * Railway chama a cada poucos segundos.
 */
module.exports = function requestId(req, res, next) {
  const recebido = req.get('X-Request-Id');
  const reqId = recebido && ID_VALIDO.test(recebido) ? recebido : randomUUID();
  res.setHeader('X-Request-Id', reqId);

  const inicio = process.hrtime.bigint();
  const registrar = req.originalUrl.startsWith('/api/') && !req.originalUrl.startsWith('/api/health');
  if (registrar) {
    res.on('finish', () => {
      const ms = Number(process.hrtime.bigint() - inicio) / 1e6;
      const nivel = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
      logger[nivel]('requisição', { reqId, metodo: req.method, rota: req.baseUrl + (req.route?.path || req.path), status: res.statusCode, ms: Math.round(ms) });
    });
  }
  logger.comContexto({ reqId }, next);
};
