const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = require('express-rate-limit');
const jwt = require('jsonwebtoken');
require('dotenv').config();

// Rate limiter de LOGIN por IP — pega spray/credential-stuffing contra
// MUITAS contas diferentes a partir de um mesmo IP (limite mais alto pois
// cobre todo o trafego do IP, nao uma conta especifica).
const loginLimiterByIP = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: process.env.NODE_ENV === 'development' ? 200 : 20,
  message: 'Muitas tentativas de login a partir deste IP. Tente novamente em 15 minutos.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => ipKeyGenerator(req, res),
});

// Rate limiter de LOGIN por CONTA — pega brute force distribuido contra
// UMA conta especifica a partir de varios IPs diferentes (limite baixo,
// chaveado apenas pelo e-mail, independente do IP de origem).
const loginLimiterByAccount = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutos
  max: process.env.NODE_ENV === 'development' ? 100 : 5,
  message: 'Muitas tentativas de login para esta conta. Tente novamente em 15 minutos.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    const email = String(req.body?.email || '').toLowerCase().trim();
    return email || ipKeyGenerator(req, res);
  },
});

// Mantido para compatibilidade — usar loginLimiterByIP + loginLimiterByAccount
// juntos nas rotas de login (protege contra os dois vetores de brute force).
const loginLimiter = loginLimiterByAccount;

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

// Rate limiter de RESET DE SENHA por IP — pega enumeracao/spray de e-mails
// a partir de um mesmo IP.
const passwordResetLimiterByIP = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 20,
  message: 'Muitas tentativas a partir deste IP. Tente novamente em 1 hora.',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => ipKeyGenerator(req, res),
});

// Rate limiter para senha reset por CONTA - máximo 3 por hora
const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hora
  max: 3,
  message: 'Muitas tentativas de reset de senha. Tente novamente em 1 hora.',   
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req, res) => {
    const email = String(req.body?.email || '').toLowerCase().trim();
    return email || ipKeyGenerator(req, res);
  }
});

// Consulta de CEP: o servidor repassa ao ViaCEP, entao sem limite proprio a
// rota viraria um proxy aberto para martelar o servico de terceiros.
const cepLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  message: { message: 'Muitas consultas de CEP. Preencha o endereço manualmente.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// "Avise-me quando chegar" recebe e-mail de qualquer visitante: sem limite,
// vira um jeito de mandar e-mail da loja para endereços de terceiros.
const avisoLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { message: 'Muitos pedidos de aviso. Tente de novo mais tarde.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Alias: forgotPasswordLimiter é o mesmo que passwordResetLimiter (para clareza nas rotas)
const forgotPasswordLimiter = passwordResetLimiter;

module.exports = {
  loginLimiter,
  loginLimiterByIP,
  loginLimiterByAccount,
  registerLimiter,
  apiLimiter,
  passwordResetLimiter,
  passwordResetLimiterByIP,
  forgotPasswordLimiter,
  cepLimiter,
  avisoLimiter,
};
