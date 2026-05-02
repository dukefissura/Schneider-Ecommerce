const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Rate limiter para login - máximo 5 tentativas por 15 minutos por IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: process.env.NODE_ENV === 'development' ? 100 : 5,
  message: 'Muitas tentativas de login. Tente novamente em 15 minutos.',        
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers     
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
  keyGenerator: (req, res) => {
    // Usar email como chave se disponível, senão IP com IPv6 support
    return req.body.email || ipKeyGenerator(req, res);
  }
});

// Rate limiter para registro - máximo 3 por hora por IP (20 em desenvolvimento)
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: process.env.NODE_ENV === 'development' ? 20 : 3,
  message: 'Muitas tentativas de registro. Tente novamente em 1 hora.',
  standardHeaders: true,
  legacyHeaders: false
});

// Extrai user ID do JWT verificando a assinatura (seguro contra forjamento)
const getUserKey = (req) => {
  try {
    const auth = req.headers.authorization;
    if (auth && auth.startsWith('Bearer ')) {
      const token = auth.slice(7);
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      if (payload && payload.id) return `user:${payload.id}`;
    }
  } catch (_) { /* token inválido ou expirado, usar IP */ }
  return null;
};

// Rate limiter para API geral - chaveado por usuário (se autenticado) ou IP
// Limite generoso pois o admin pode disparar muitas requisições simultâneas
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: 500,
  message: 'Muitas requisições. Tente novamente mais tarde.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    return getUserKey(req) || ipKeyGenerator(req, res);
  },
});

// Rate limiter para senha reset - máximo 3 por hora
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3,
  message: 'Muitas tentativas de reset de senha. Tente novamente em 1 hora.',   
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    return req.body.email || ipKeyGenerator(req, res);
  }
});

// Alias: forgotPasswordLimiter é o mesmo que passwordResetLimiter (para clareza nas rotas)
const forgotPasswordLimiter = passwordResetLimiter;

module.exports = {
  loginLimiter,
  registerLimiter,
  apiLimiter,
  passwordResetLimiter,
  forgotPasswordLimiter
};
