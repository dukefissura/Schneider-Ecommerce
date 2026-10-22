const crypto = require('crypto');
const { Op } = require('sequelize');
const {
  User, Address, Favorite, Notification, Review, ReviewVote,
  OAuthExchangeCode, ActivityLog, CartItem, AvisoDeEstoque,
} = require('../models');
const { sequelize } = require('../config/database');

/**
 * Remove os dados pessoais de um usuario preservando o que a lei obriga a
 * manter.
 *
 * Um `destroy()` na linha do usuario nao serve: `orders.userId` referencia
 * `users.id`, entao o delete ou falha na FK ou deixa o pedido orfao — e a
 * propria Politica de Privacidade promete guardar pedidos e notas fiscais
 * "pelo prazo exigido por lei". O art. 16 da LGPD permite exatamente essa
 * retencao para cumprimento de obrigacao legal.
 *
 * Entao a conta e anonimizada, nao apagada: o vinculo com o pedido continua
 * existindo para a contabilidade, mas nao aponta mais para uma pessoa
 * identificavel.
 *
 * Some: nome, e-mail, telefone, CPF, senha, enderecos, favoritos,
 * notificacoes, avaliacoes, votos, sessoes e registros de acesso.
 * Fica: o pedido, seus itens e o endereco de entrega gravado nele (dado
 * fiscal da nota, nao cadastro).
 *
 * @param {number} userId
 * @returns {Promise<{ok: boolean, motivo?: string}>}
 */
async function anonymizeUser(userId) {
  const transaction = await sequelize.transaction();
  try {
    const user = await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user) {
      await transaction.rollback();
      return { ok: false, motivo: 'not_found' };
    }

    // Um admin nao pode se auto-remover as cegas: se for o unico, a loja fica
    // sem quem administre e o seed do boot so cria admin quando nao existe
    // nenhum com aquele e-mail.
    if (user.role === 'admin') {
      const outrosAdmins = await User.count({
        where: { role: 'admin', id: { [Op.ne]: userId } },
        transaction,
      });
      if (outrosAdmins === 0) {
        await transaction.rollback();
        return { ok: false, motivo: 'ultimo_admin' };
      }
    }

    // Sufixo aleatorio: `email` e `cpf` sao UNIQUE, entao um placeholder fixo
    // impediria a segunda anonimizacao.
    const marca = crypto.randomBytes(8).toString('hex');

    await Promise.all([
      Address.destroy({ where: { userId }, transaction }),
      Favorite.destroy({ where: { userId }, transaction }),
      Notification.destroy({ where: { userId }, transaction }),
      ReviewVote.destroy({ where: { userId }, transaction }),
      Review.destroy({ where: { userId }, transaction }),
      // O carrinho salvo no servidor diz o que a pessoa pretendia comprar.
      CartItem.destroy({ where: { userId }, transaction }),
      // Encerra as sessoes abertas. `passwordChangedAt` abaixo ja invalida
      // todo JWT emitido antes de agora (ver middleware/auth.js); limpar os
      // codigos OAuth evita que um redirect em voo vire sessao nova.
      OAuthExchangeCode.destroy({ where: { userId }, transaction }),
      // O IP e dado pessoal e a politica promete 6 meses — na exclusao,
      // some junto.
      ActivityLog.destroy({ where: { userId }, transaction }),
      // Pedidos de "avise-me quando chegar" ficam pelo e-mail, não pela conta.
      AvisoDeEstoque.destroy({ where: { email: user.email }, transaction }),
    ]);

    await user.update({
      name: 'Usuário removido',
      email: `removido+${marca}@invalido.local`,
      cpf: null,
      phone: null,
      password: crypto.randomBytes(32).toString('hex'),
      role: 'customer',
      emailVerified: false,
      emailVerifyToken: null,
      emailVerifyExpires: null,
      resetToken: null,
      resetTokenExpires: null,
      passwordChangedAt: new Date(),
    }, { transaction });

    await transaction.commit();
    return { ok: true };
  } catch (err) {
    await transaction.rollback();
    throw err;
  }
}

/**
 * Aplica a retencao de registros de acesso prometida na Politica de
 * Privacidade ("por 6 meses, conforme o art. 15 do Marco Civil").
 *
 * O ActivityLog guarda `ip`, que e dado pessoal, e nao tinha nenhuma rotina
 * de expurgo — a retencao real era infinita, contradizendo o documento
 * publicado no proprio site.
 *
 * @returns {Promise<number>} quantos registros foram removidos
 */
async function purgeOldActivityLogs() {
  const meses = Number(process.env.ACTIVITY_LOG_RETENTION_MONTHS ?? 6);
  if (!Number.isFinite(meses) || meses <= 0) return 0;

  const limite = new Date();
  limite.setMonth(limite.getMonth() - meses);

  return ActivityLog.destroy({ where: { createdAt: { [Op.lt]: limite } } });
}

module.exports = { anonymizeUser, purgeOldActivityLogs };
