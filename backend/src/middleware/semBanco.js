/**
 * Porta de entrada da página de manutenção. Fica fechada em dois casos:
 * - modo sem banco (MODO_SEM_BANCO=true), enquanto o MySQL não responde;
 * - modo manutenção (MODO_MANUTENCAO=true), enquanto a variável estiver ligada,
 *   mesmo com o banco no ar.
 * Fechada, nada passa daqui para as rotas da loja.
 *
 * Vem depois dos arquivos estáticos, então logo, CSS e JS continuam servidos.
 * Sem esta porta, cada requisição ficaria esperando o tempo-limite de conexão
 * do banco para terminar em erro.
 *
 * Tudo responde 503 com Retry-After:
 * - o Google entende que é passageiro e não tira as páginas do índice;
 * - o Mercado Pago repete o aviso de pagamento depois. Com 200, o aviso se
 *   perderia e o pedido pago ficaria como pendente.
 */
const RETRY_AFTER_S = 3600;

// Não tocam no banco: o healthcheck precisa responder para o deploy concluir.
const LIVRES = /^\/(api\/health|robots\.txt)\/?$/i;

/**
 * @param {object} opcoes
 * @param {() => boolean} opcoes.bancoPronto true libera a loja
 * @param {string} opcoes.paginaManutencao arquivo HTML servido às páginas
 * @param {(req) => boolean} [opcoes.liberar] exceções além do healthcheck
 */
function criarPortaoSemBanco({ bancoPronto, paginaManutencao, liberar = () => false }) {
  return (req, res, next) => {
    if (bancoPronto() || LIVRES.test(req.path) || liberar(req)) return next();

    res.setHeader('Retry-After', String(RETRY_AFTER_S));
    res.setHeader('Cache-Control', 'no-store');

    if (/^\/api(\/|$)/i.test(req.path)) {
      return res.status(503).json({ message: 'A loja on-line está em manutenção.', code: 'MANUTENCAO' });
    }
    return res.status(503).sendFile(paginaManutencao, (err) => {
      // Sem o build do frontend não há página: responde em texto mesmo.
      if (err && !res.headersSent) res.type('text').send('A loja on-line está em manutenção.');
    });
  };
}

/**
 * Tenta iniciar o banco até conseguir, sem derrubar o processo: quando o MySQL
 * volta, a loja volta sozinha, sem novo deploy.
 *
 * @param {() => Promise<void>} iniciar sincroniza o schema e liga os jobs
 * @param {{intervaloMs?: number, aoFalhar?: (err: Error) => void}} [opcoes]
 */
async function esperarBanco(iniciar, { intervaloMs = 60000, aoFalhar = () => {} } = {}) {
  for (;;) {
    try {
      await iniciar();
      return;
    } catch (err) {
      aoFalhar(err);
      // unref: a espera não segura o processo no desligamento.
      await new Promise((ok) => { setTimeout(ok, intervaloMs).unref(); });
    }
  }
}

module.exports = { criarPortaoSemBanco, esperarBanco };
