const jwt = require('jsonwebtoken');
require('dotenv').config();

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

  // Verifica se o token foi revogado (logout) — jti pode nao existir em
  // tokens antigos emitidos antes desta mudanca; nesse caso a checagem
  // simplesmente nao encontra nada e o token segue valido ate expirar.
  if (decoded.jti) {
    try {
      const { RevokedToken } = require('../models');
      const revoked = await RevokedToken.findByPk(decoded.jti);
      if (revoked) {
        return res.status(401).json({ message: 'Token revogado. Faça login novamente.', code: 'TOKEN_REVOKED' });
      }
    } catch (dbErr) {
      // Falha ao checar revogacao nao deve travar toda a API; loga e segue.
      console.error('[auth] Failed to check token revocation:', dbErr.message);
    }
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

const optionalAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) return next();

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (!err && user) {
      req.user = user;
    }
    next();
  });
};

module.exports = { authenticateToken, adminOnly, optionalAuth };
