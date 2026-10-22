const AvisoDeEstoqueService = require('../services/AvisoDeEstoqueService');
const logger = require('../utils/logger');

/** POST /api/products/:id/aviso — { email } */
exports.inscrever = async (req, res) => {
  try {
    const { status, token } = await AvisoDeEstoqueService.inscrever(Number(req.params.id), req.body.email);
    if (status === 'nao-encontrado') return res.status(404).json({ message: 'Produto não encontrado.' });
    if (status === 'tem-estoque') return res.status(409).json({ message: 'Este produto já tem estoque. Você pode comprar agora.' });
    return res.status(201).json({ message: 'Pronto. Mandamos um e-mail quando o produto voltar ao estoque.', token });
  } catch (error) {
    logger.error('Erro ao registrar aviso de estoque', error);
    return res.status(500).json({ message: 'Não foi possível registrar o aviso. Tente de novo.' });
  }
};

/** DELETE /api/avisos/:token — cancelamento logo depois de pedir, sem login. */
exports.cancelar = async (req, res) => {
  try {
    const havia = await AvisoDeEstoqueService.cancelar(String(req.params.token));
    // Mesma resposta com ou sem pedido: o link não serve para descobrir nada.
    return res.json({ message: havia ? 'Aviso cancelado.' : 'Não há aviso ativo para este link.' });
  } catch (error) {
    logger.error('Erro ao cancelar aviso de estoque', error);
    return res.status(500).json({ message: 'Não foi possível cancelar. Tente de novo.' });
  }
};
