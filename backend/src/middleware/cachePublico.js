/**
 * Cache HTTP para leituras públicas do catálogo (produtos, categorias,
 * banners, configurações). Toda página da loja busca essas rotas; sem cache,
 * cada navegação refazia as mesmas consultas.
 *
 * - 30 s de validade, sem servir cópia vencida: um preço alterado no admin
 *   aparece na loja em até 30 s. (Com stale-while-revalidate o navegador
 *   mostrava a cópia velha por minutos — preço exibido diferente do
 *   cobrado.) Mesmo nesse intervalo o valor cobrado é o do servidor e o
 *   carrinho avisa quando o preço mudou.
 * - O ETag fraco do Express responde 304 quando nada mudou.
 * - Resposta de erro nunca fica em cache (um 500 passageiro ficaria um
 *   minuto na tela).
 * - Só visitante sem login usa o cache. Com token a resposta é sempre
 *   fresca: o admin edita uma categoria e recarrega a lista na hora, e
 *   algumas rotas mudam para ele (banners desligados). O `Vary:
 *   Authorization` impede o navegador de servir a cópia anônima a quem
 *   entrou na conta. O grosso do tráfego da loja é anônimo.
 */
module.exports = function cachePublico({ segundos = 30 } = {}) {
  return (req, res, next) => {
    if (req.method !== 'GET') return next();
    res.vary('Authorization');
    res.setHeader('Cache-Control', req.headers.authorization ? 'private, no-store' : `public, max-age=${segundos}`);

    const writeHead = res.writeHead;
    res.writeHead = function (...args) {
      const status = typeof args[0] === 'number' ? args[0] : this.statusCode;
      if (status >= 400) this.setHeader('Cache-Control', 'no-store');
      return writeHead.apply(this, args);
    };
    next();
  };
};
