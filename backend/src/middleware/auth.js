const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
require('dotenv').config();

/**
 * Verifica se um token decodificado ainda e valido alem da assinatura:
 *  - nao pode estar na blocklist de revogacao (logout);
 *  - nao pode ter sido emitido antes da ultima troca de senha do usuario.
 *
 * @param {object} decoded payload ja verificado do JWT
 * @returns {Promise<{ok: true} | {ok: false, status: number, message: string, code: string}>}
 */
const checkTokenStillValid = async (decoded) => {
  const { RevokedToken, User } = require('../models');

  // Revogacao individual (logout). O `jti` pode nao existir em tokens
  // antigos emitidos antes desta funcionalidade — nesse caso a checagem
  // simplesmente nao encontra nada e o token segue valido ate expirar.
  if (decoded.jti) {
    const revoked = await RevokedToken.findByPk(decoded.jti);
    if (revoked) {
      return {
        ok: false,
        status: 401,
        message: 'Token revogado. Faça login novamente.',
        code: 'TOKEN_REVOKED',
      };
    }
  }

  // Invalidacao em massa por troca de senha: qualquer token emitido antes
  // da troca deixa de valer, em todos os dispositivos.
  if (decoded.iat && decoded.id) {
    const user = await User.findByPk(decoded.id, { attributes: ['passwordChangedAt'] });
    if (user?.passwordChangedAt) {
      // `iat` esta em segundos; arredonda a data para baixo antes de comparar
      // para evitar falso positivo pelos milissegundos gravados no banco.
      const changedAtSeconds = Math.floor(new Date(user.passwordChangedAt).getTime() / 1000);
      if (decoded.iat < changedAtSeconds) {
        return {
          ok: false,
          status: 401,
          message: 'Senha alterada. Faça login novamente.',
          code: 'PASSWORD_CHANGED',
        };
      }
    }
  }

  return { ok: true };
};

const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'Access token required' });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return res.status(403).json({ message: 'Invalid or expired token' });
  }

  try {
    const check = await checkTokenStillValid(decoded);
    if (!check.ok) {
      return res.status(check.status).json({ message: check.message, code: check.code });
    }
  } catch (dbErr) {
    /* Falha fechada. Antes esta checagem seguia adiante com o token quando o
       banco falhava, o que fazia logout e "sair de todos os dispositivos"
       pararem de valer justamente durante uma instabilidade — uma janela em
       que token roubado volta a funcionar.

       Deixar passar tambem nao comprava disponibilidade: as rotas protegidas
       consultam o banco logo em seguida e falhariam do mesmo jeito. O 503 diz
       "tente de novo" sem derrubar a sessao, que e o que um 401 faria. */
    logger.error('[auth] Failed to validate token state:', dbErr.message);
    return res.status(503).json({
      message: 'Não foi possível validar sua sessão agora. Tente novamente em instantes.',
      code: 'AUTH_STATE_UNAVAILABLE',
    });
  }

  req.user = decoded;
  next();
};

const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      message: 'Admin access required',
      code: 'ADMIN_REQUIRED'
    });
  }
  next();
};

/**
 * Autenticacao opcional: popula req.user quando ha um token valido, mas
 * deixa a requisicao seguir quando nao ha. Aplica as MESMAS checagens de
 * revogacao e troca de senha do authenticateToken — um token revogado nao
 * deve ser tratado como sessao valida em lugar nenhum.
 */
const optionalAuth = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return next();

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (_) {
    return next(); // token invalido/expirado: segue como anonimo
  }

  try {
    const check = await checkTokenStillValid(decoded);
    if (!check.ok) return next(); // revogado ou pos-troca de senha: anonimo
  } catch (dbErr) {
    /* Aqui falhar fechado e seguir como anonimo, nao devolver erro: a rota
       funciona sem sessao. Antes o token era aceito sem a checagem de
       revogacao, que e exatamente o que esta funcao promete aplicar. */
    logger.error('[auth] Failed to validate optional token state:', dbErr.message);
    return next();
  }

  req.user = decoded;
  next();
};

module.exports = { authenticateToken, adminOnly, optionalAuth };
