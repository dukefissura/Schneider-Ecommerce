const axios = require('axios');
const crypto = require('crypto');
const { Op } = require('sequelize');
const { User, OAuthExchangeCode } = require('../models');
const generateToken = require('../utils/generateToken');
const { log: activityLog } = require('./ActivityLogController');
const logger = require('../utils/logger');

const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:3000';
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_REDIRECT_URI = process.env.GOOGLE_REDIRECT_URI;
const FACEBOOK_CLIENT_ID = process.env.FACEBOOK_CLIENT_ID;
const FACEBOOK_CLIENT_SECRET = process.env.FACEBOOK_CLIENT_SECRET;
const FACEBOOK_REDIRECT_URI = process.env.FACEBOOK_REDIRECT_URI;

/**
 * Gera um codigo de troca de curta duracao (60s) para o fluxo de login
 * social. Evita colocar o JWT diretamente na URL de redirect (nunca fica
 * em logs de servidor, historico do navegador ou cabecalhos Referer).
 */
const createExchangeCode = async (userId) => {
  const code = crypto.randomBytes(24).toString('hex');
  await OAuthExchangeCode.create({
    code,
    userId,
    expiresAt: new Date(Date.now() + 60 * 1000),
  });
  return code;
};

/**
 * Generate a HMAC-signed, time-bound OAuth state parameter.
 * Stateless CSRF protection: verifiable without a session store.
 */
const generateOAuthState = () => {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET must be set');
  const nonce = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now().toString();
  const payload = `${nonce}.${timestamp}`;
  const signature = crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(payload)
    .digest('hex');
  return `${payload}.${signature}`;
};

/**
 * Verify an OAuth state parameter.
 * Rejects states older than 10 minutes or with invalid signatures.
 */
const verifyOAuthState = (state) => {
  if (!process.env.JWT_SECRET) return false;
  if (!state || typeof state !== 'string') return false;
  const parts = state.split('.');
  if (parts.length !== 3) return false;
  const [nonce, timestamp, signature] = parts;
  const payload = `${nonce}.${timestamp}`;
  const expectedSig = crypto
    .createHmac('sha256', process.env.JWT_SECRET)
    .update(payload)
    .digest('hex');
  let isValidSig = false;
  try {
    isValidSig = crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(expectedSig, 'hex')
    );
  } catch (_) {
    return false;
  }
  const isRecent = (Date.now() - parseInt(timestamp, 10)) < 10 * 60 * 1000;
  return isValidSig && isRecent;
};

/**
 * Cria (ou recupera) o usuario de um login social.
 *
 * `emailVerified` NAO e opcional aqui: o vinculo entre a conta social e a
 * conta local e feito pelo e-mail, entao aceitar um e-mail que o provedor nao
 * verificou permitiria assumir uma conta de senha ja existente — inclusive a
 * do admin — apenas cadastrando o mesmo endereco no provedor. O Google devolve
 * `email_verified` no userinfo justamente para isto.
 *
 * @param {{ email: string, name: string, emailVerified: boolean }} perfil
 */
const createOrUpdateSocialUser = async ({ email, name, emailVerified }) => {
  if (!email) {
    throw new Error('E-mail é necessário para login social');
  }

  if (emailVerified !== true) {
    throw new Error('O provedor não confirmou a titularidade deste e-mail');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const [user, created] = await User.findOrCreate({
    where: { email: normalizedEmail },
    defaults: {
      name: name?.trim() || normalizedEmail,
      email: normalizedEmail,
      password: crypto.randomBytes(16).toString('hex'),
      role: 'customer',
      // O provedor ja confirmou o e-mail; exigir a confirmacao interna de novo
      // deixaria a conta recem-criada sem conseguir fazer login.
      emailVerified: true,
    },
  });

  if (!created && name && !user.name) {
    user.name = name.trim();
    await user.save();
  }

  return user;
};

exports.redirectGoogle = (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    return res.status(500).json({ message: 'Google OAuth is not configured.' });
  }

  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: GOOGLE_REDIRECT_URI,
    response_type: 'code',
    scope: 'openid email profile',
    access_type: 'offline',
    prompt: 'select_account',
    state: generateOAuthState(),
  });

  res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
};

exports.googleCallback = async (req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REDIRECT_URI) {
    return res.status(500).json({ message: 'Google OAuth is not configured.' });
  }

  const { code, state } = req.query;
  if (!verifyOAuthState(state)) {
    return res.status(400).json({ message: 'Invalid or expired OAuth state. Please try again.' });
  }

  if (!code) {
    return res.status(400).json({ message: 'No code provided by Google.' });
  }

  try {
    const tokenResponse = await axios.post(
      'https://oauth2.googleapis.com/token',
      new URLSearchParams({
        code,
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: GOOGLE_REDIRECT_URI,
        grant_type: 'authorization_code',
      }).toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    const accessToken = tokenResponse.data.access_token;
    const profileResponse = await axios.get('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    });

    const profile = profileResponse.data;
    const user = await createOrUpdateSocialUser({
      email: profile.email,
      name: profile.name || profile.email,
      // O userinfo do Google devolve `email_verified` como booleano.
      emailVerified: profile.email_verified === true,
    });

    // Nunca colocar o JWT na URL — troca um codigo de uso unico e curta
    // duracao pelo token via POST /api/auth/exchange (corpo, nao URL).
    // NOME DIFERENTE de `code` (o authorization code do provedor, acima):
    // reusar o nome aqui criaria uma temporal dead zone que quebra a leitura
    // de `code` no inicio deste mesmo bloco try.
    const exchangeCode = await createExchangeCode(user.id);
    const redirectUrl = `${FRONTEND_URL}/login?code=${encodeURIComponent(exchangeCode)}&social=google`;
    return res.redirect(redirectUrl);
  } catch (error) {
    logger.error('Google OAuth callback failed:', error.response?.data || error.message);
    return res.status(500).json({
      message: 'Google login failed',
      ...(process.env.NODE_ENV === 'development' && { error: error.response?.data || error.message }),
    });
  }
};

exports.redirectFacebook = (req, res) => {
  if (!FACEBOOK_CLIENT_ID || !FACEBOOK_CLIENT_SECRET || !FACEBOOK_REDIRECT_URI) {
    return res.status(500).json({ message: 'Facebook OAuth is not configured.' });
  }

  const params = new URLSearchParams({
    client_id: FACEBOOK_CLIENT_ID,
    redirect_uri: FACEBOOK_REDIRECT_URI,
    state: generateOAuthState(),
    response_type: 'code',
    scope: 'email,public_profile',
  });

  res.redirect(`https://www.facebook.com/v16.0/dialog/oauth?${params.toString()}`);
};

exports.facebookCallback = async (req, res) => {
  if (!FACEBOOK_CLIENT_ID || !FACEBOOK_CLIENT_SECRET || !FACEBOOK_REDIRECT_URI) {
    return res.status(500).json({ message: 'Facebook OAuth is not configured.' });
  }

  const { code, state } = req.query;
  if (!verifyOAuthState(state)) {
    return res.status(400).json({ message: 'Invalid or expired OAuth state. Please try again.' });
  }

  if (!code) {
    return res.status(400).json({ message: 'No code provided by Facebook.' });
  }

  try {
    const tokenResponse = await axios.get('https://graph.facebook.com/v16.0/oauth/access_token', {
      params: {
        client_id: FACEBOOK_CLIENT_ID,
        client_secret: FACEBOOK_CLIENT_SECRET,
        redirect_uri: FACEBOOK_REDIRECT_URI,
        code,
      },
    });

    const accessToken = tokenResponse.data.access_token;
    const profileResponse = await axios.get('https://graph.facebook.com/me', {
      params: {
        fields: 'id,name,email',
        access_token: accessToken,
      },
    });

    const profile = profileResponse.data;
    if (!profile.email) {
      throw new Error('Facebook did not return an email address.');
    }

    const user = await createOrUpdateSocialUser({
      email: profile.email,
      name: profile.name || profile.email,
      /* O Graph API nao expoe um `email_verified`: o campo `email` traz o
         endereco primario da conta, que o Facebook exige confirmar no
         cadastro. E o sinal mais forte disponivel neste provedor — mais fraco
         que o do Google, que declara a verificacao explicitamente. Se um dia
         o vinculo automatico com conta local existente precisar ser mais
         estrito, e por aqui que ele deve ser cortado. */
      emailVerified: true,
    });

    // Nunca colocar o JWT na URL — troca um codigo de uso unico e curta
    // duracao pelo token via POST /api/auth/exchange (corpo, nao URL).
    // Nome diferente de `code` pelo mesmo motivo do callback do Google.
    const exchangeCode = await createExchangeCode(user.id);
    const redirectUrl = `${FRONTEND_URL}/login?code=${encodeURIComponent(exchangeCode)}&social=facebook`;
    return res.redirect(redirectUrl);
  } catch (error) {
    logger.error('Facebook OAuth callback failed:', error.response?.data || error.message);
    return res.status(500).json({
      message: 'Facebook login failed',
      ...(process.env.NODE_ENV === 'development' && { error: error.response?.data || error.message }),
    });
  }
};

/**
 * POST /api/auth/exchange
 * Troca um codigo de uso unico (emitido apos login social) pelo JWT real.
 * O codigo expira em 60s e so pode ser usado uma vez — se o codigo vazar
 * (ex: aparecer em algum log), a janela de exploracao e minima e o JWT
 * em si nunca trafega pela URL.
 */
exports.exchangeCode = async (req, res) => {
  try {
    const { code } = req.body;
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ message: 'Código de troca é obrigatório.' });
    }

    /* Consome o codigo em uma unica instrucao. Antes eram quatro passos —
       buscar, conferir `used`, marcar, salvar — e duas requisicoes simultaneas
       com o mesmo codigo passavam pela conferencia antes de qualquer uma
       gravar, entao as duas recebiam token. So explorável se o codigo vazar,
       mas nesse caso um atacante correndo com a vitima obtinha sessao.

       O UPDATE condicional resolve no banco: quem chega depois encontra
       used = true e nao afeta nenhuma linha. */
    const [affectedRows] = await OAuthExchangeCode.update(
      { used: true },
      { where: { code, used: false, expiresAt: { [Op.gt]: new Date() } } }
    );

    if (affectedRows === 0) {
      return res.status(400).json({ message: 'Código de troca inválido ou expirado.' });
    }

    const exchange = await OAuthExchangeCode.findByPk(code);
    const user = await User.findByPk(exchange.userId);
    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    // Registro de acesso (Marco Civil, art. 15; guardado 6 meses — ver
    // PrivacyService.purgeOldActivityLogs). So IP e data/hora.
    activityLog(user.id, 'login', 'user', user.id, null, req.ip);

    const token = generateToken(user);
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    logger.error('Exchange code error:', error.message);
    res.status(500).json({ message: 'Erro ao trocar código.' });
  }
};
