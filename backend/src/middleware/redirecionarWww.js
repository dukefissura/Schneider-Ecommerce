/**
 * Manda www.<dominio> para o dominio sem www, mantendo caminho e query.
 *
 * Os dois nomes apontam para o mesmo servico no Railway. Sem o redirecionamento
 * a loja inteira fica duplicada em dois enderecos, e o Google divide a
 * relevancia entre eles. GET/HEAD recebem 301; o resto 308, que preserva o
 * metodo e o corpo (um POST com 301 viraria GET no navegador).
 *
 * Depende de `trust proxy`: atras do proxy do Railway, req.hostname e
 * req.protocol vem do X-Forwarded-*.
 */
module.exports = function redirecionarWww(req, res, next) {
  const host = req.hostname || '';
  if (!host.toLowerCase().startsWith('www.')) return next();
  const status = req.method === 'GET' || req.method === 'HEAD' ? 301 : 308;
  return res.redirect(status, `${req.protocol}://${host.slice(4)}${req.originalUrl}`);
};
