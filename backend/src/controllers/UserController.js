const crypto = require('crypto');
const { hashPassword } = require('../utils/passwordHash');
const { User, RevokedToken } = require('../models');
const EmailService = require('../services/EmailService');
const { validatePassword } = require('../utils/passwordValidator');
const { escapeLikeString } = require('../utils/validators');
const { Op } = require('sequelize');
const generateToken = require('../utils/generateToken');
const { log: activityLog } = require('./ActivityLogController');
const { anonymizeUser } = require('../services/PrivacyService');
const logger = require('../utils/logger');

exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, cpf } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Preencha nome, e-mail e senha.',
        details: 'Preencha nome, e-mail e senha.'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: 'Confira o e-mail: o formato não é válido.',
        details: 'Confira o e-mail: o formato não é válido.'
      });
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        message: passwordValidation.message,
        details: passwordValidation.message
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      // `code` estavel para a tela oferecer "entrar" e "recuperar a senha" sem
      // depender do texto da mensagem.
      return res.status(400).json({ message: 'Já existe uma conta com este e-mail.', code: 'EMAIL_EM_USO' });
    }

    // Check if CPF already used (if provided) com validacao
    if (cpf) {
      // Validar formato CPF: 11 dígitos
      const cleanCPF = cpf.replace(/\D/g, '');
      if (cleanCPF.length !== 11) {
        return res.status(400).json({ message: 'CPF deve conter exatamente 11 dígitos' });
      }
      const existingCPF = await User.findOne({ where: { cpf: cleanCPF } });
      if (existingCPF) {
        return res.status(400).json({ message: 'Este CPF já está cadastrado em outra conta.' });
      }
    }

    // Create user
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const hashedVerifyToken = crypto.createHash('sha256').update(verifyToken).digest('hex');

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      phone: phone || null,
      cpf: cpf || null,
      role: 'customer',
      emailVerified: false,
      emailVerifyToken: hashedVerifyToken,
      emailVerifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    let emailSent = false;
    // Send verification email
    const verifyLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email?token=${verifyToken}&email=${encodeURIComponent(user.email)}`;
    try {
      await EmailService.sendEmailVerification({ name: user.name, email: user.email }, verifyLink);
      emailSent = true;
    } catch (err) {
      logger.error('⚠️  Failed to send verification email:', err.message);
    }

    res.status(201).json({
      message: 'Conta criada! Verifique seu e-mail para ativar a conta.',
      emailSent,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        emailVerified: false,
      },
    });
  } catch (error) {
    logger.error('Registration error:', error);
    res.status(500).json({
      message: 'Erro no servidor. Tente de novo em instantes.',
      ...(process.env.NODE_ENV === 'development' && {
        error: error.message,
        details: error.errors?.[0]?.message
      })
    });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ where: { email } });
    if (!user) {
      return res.status(401).json({ message: 'E-mail ou senha incorretos.' });
    }

    const isValidPassword = await user.validPassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'E-mail ou senha incorretos.' });
    }

    const isEmailVerified =
      user.emailVerified === true ||
      user.emailVerified === 1 ||
      user.emailVerified === '1';

    if (!isEmailVerified) {
      return res.status(403).json({
        message: 'Confirme seu e-mail antes de entrar: enviamos um link quando você criou a conta.',
      });
    }

    // Registro de acesso (Marco Civil, art. 15; guardado 6 meses — ver
    // PrivacyService.purgeOldActivityLogs). So IP e data/hora.
    activityLog(user.id, 'login', 'user', user.id, null, req.ip);

    const token = generateToken(user);

    res.json({
      message: 'Login realizado.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * POST /api/users/logout
 * Revoga o token JWT atual (via jti) adicionando-o à blocklist —
 * torna-o inutilizável mesmo que ainda não tenha expirado, fechando a
 * janela de exposição caso o token tenha sido interceptado.
 */
exports.logout = async (req, res) => {
  try {
    const jti = req.user?.jti;
    const exp = req.user?.exp;
    if (jti && exp) {
      await RevokedToken.findOrCreate({
        where: { jti },
        defaults: { expiresAt: new Date(exp * 1000) },
      });
    }
    res.json({ message: 'Logout realizado com sucesso.' });
  } catch (error) {
    logger.error('Logout error:', error);
    // Mesmo se a revogação falhar, o cliente já limpou o token localmente —
    // não bloquear o fluxo de logout por um erro de infraestrutura.
    res.json({ message: 'Logout realizado com sucesso.' });
  }
};

exports.getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: { exclude: ['password'] },
    });
    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      cpf: user.cpf,
      role: user.role,
      createdAt: user.createdAt,
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, cpf } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    if (name) user.name = name.trim();
    if (phone) user.phone = phone;
    if (cpf) {
      const cleanCPF = cpf.replace(/\D/g, '');
      if (cleanCPF.length !== 11) {
        return res.status(400).json({ message: 'CPF deve conter exatamente 11 dígitos' });
      }
      const existingCPF = await User.findOne({ where: { cpf: cleanCPF } });
      if (existingCPF && existingCPF.id !== req.user.id) {
        return res.status(400).json({ message: 'Este CPF já está cadastrado em outra conta.' });
      }
      user.cpf = cleanCPF;
    }

    await user.save();

    res.json({
      message: 'Dados atualizados.',
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        cpf: user.cpf,
        role: user.role,
      },
    });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validar entrada
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Informe a senha atual e a nova.' });
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({ message: passwordValidation.message });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'Usuário não encontrado.' });
    }

    // Verificar senha atual
    const isValidPassword = await user.validPassword(currentPassword);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'A senha atual está incorreta.' });
    }

    // Atualizar senha. `passwordChangedAt` invalida todos os JWTs emitidos
    // antes deste instante — trocar a senha derruba as sessoes abertas em
    // outros dispositivos (e a de um eventual atacante).
    user.password = await hashPassword(newPassword);
    user.passwordChangedAt = new Date();
    await user.save();

    // Emite um token novo para que o proprio usuario nao seja deslogado
    // pela invalidacao que ele acabou de disparar.
    const token = generateToken(user);

    res.json({ message: 'Senha alterada.', token });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;

    // Busca e filtro no servidor: as telas filtravam no navegador so os 50
    // primeiros (o limite padrao), e cliente alem disso nao aparecia.
    const where = {};
    if (['admin', 'customer'].includes(req.query.role)) where.role = req.query.role;
    const q = String(req.query.q || '').trim().slice(0, 80);
    if (q) {
      const termo = `%${escapeLikeString(q)}%`;
      where[Op.or] = [{ name: { [Op.like]: termo } }, { email: { [Op.like]: termo } }];
    }

    const [{ count, rows }, admins, clientes] = await Promise.all([
      User.findAndCountAll({
        where,
        attributes: { exclude: ['password', 'cpf', 'emailVerifyToken', 'emailVerifyExpires', 'resetToken', 'resetTokenExpires'] },
        order: [['createdAt', 'DESC']],
        limit,
        offset,
      }),
      User.count({ where: { role: 'admin' } }),
      User.count({ where: { role: 'customer' } }),
    ]);

    res.json({ total: count, page, pages: Math.ceil(count / limit), data: rows, contagem: { admins, clientes } });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * DELETE /api/users/:id — admin remove a conta de um cliente.
 *
 * Anonimiza em vez de apagar. O `destroy()` anterior esbarrava em
 * `orders.userId`: ou falhava na FK, ou deixava o pedido orfao — e nesse caso
 * `getOrderById` passa a negar acesso a todo mundo menos admin, tornando o
 * registro fiscal inacessivel. A Politica de Privacidade tambem promete
 * guardar pedidos e notas pelo prazo legal, o que o art. 16 da LGPD permite.
 */
exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    const resultado = await anonymizeUser(id);
    if (!resultado.ok) {
      if (resultado.motivo === 'not_found') {
        return res.status(404).json({ message: 'Usuário não encontrado.' });
      }
      if (resultado.motivo === 'ultimo_admin') {
        return res.status(409).json({ message: 'Não é possível remover o único administrador da loja.' });
      }
    }

    res.json({ message: 'Dados pessoais removidos. Pedidos foram preservados por obrigação legal.' });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * DELETE /api/users/me — o titular exclui a propria conta.
 *
 * A Politica de Privacidade promete os direitos do art. 18 da LGPD "a
 * qualquer momento e sem custo", mas nao existia rota nenhuma para isso: so
 * um DELETE administrativo. O usuario dependia de pedir por e-mail.
 */
exports.deleteMyAccount = async (req, res) => {
  try {
    const resultado = await anonymizeUser(req.user.id);
    if (!resultado.ok) {
      if (resultado.motivo === 'not_found') {
        return res.status(404).json({ message: 'Usuário não encontrado.' });
      }
      if (resultado.motivo === 'ultimo_admin') {
        return res.status(409).json({
          message: 'Você é o único administrador da loja. Promova outro administrador antes de excluir sua conta.',
        });
      }
    }

    res.json({
      message: 'Sua conta foi excluída. Os pedidos já realizados são mantidos pelo prazo exigido pela legislação fiscal, sem seus dados pessoais.',
    });
  } catch (error) {
    logger.error('Erro ao excluir a própria conta:', error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.setUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!['admin', 'customer'].includes(role)) {
      return res.status(400).json({ message: 'Role inválida. Use: admin, customer' });
    }
    // Prevent self-demotion
    if (parseInt(id) === req.user.id && role !== 'admin') {
      return res.status(400).json({ message: 'Você não pode remover sua própria permissão admin' });
    }
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ message: 'Usuário não encontrado' });
    await user.update({ role });
    res.json({ message: 'Permissão atualizada', user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    logger.error(error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const { token, email } = req.query;

    if (!token || !email) {
      return res.status(400).json({ message: 'Token e e-mail são obrigatórios.' });
    }

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      where: { email: email.toLowerCase().trim(), emailVerifyToken: hashedToken },
    });

    if (!user) {
      return res.status(400).json({ message: 'Link de verificação inválido.' });
    }

    if (new Date() > user.emailVerifyExpires) {
      return res.status(400).json({ message: 'Link de verificação expirado. Solicite um novo cadastro.' });
    }

    user.emailVerified = true;
    user.emailVerifyToken = null;
    user.emailVerifyExpires = null;
    await user.save();

    // Send welcome email after verification
    EmailService.sendWelcomeEmail({ name: user.name, email: user.email })
      .catch(err => logger.error('⚠️  Failed to send welcome email:', err.message));

    const jwtToken = generateToken(user);

    res.json({
      message: 'E-mail verificado com sucesso!',
      token: jwtToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    logger.error('Verify email error:', error);
    res.status(500).json({ message: 'Erro no servidor. Tente de novo em instantes.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email provided
    if (!email) {
      return res.status(400).json({
        message: 'Informe o e-mail.',
        details: 'Informe o e-mail.'
      });
    }

    // Find user by email
    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      // For security, don't reveal if email exists
      return res.status(200).json({
        message: 'Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha.'
      });
    }

    // Generate secure reset token (32 bytes = 256 bits)
    const resetToken = crypto.randomBytes(32).toString('hex');
    
    // Hash the token for storage in DB - never store plain tokens
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Set token expiry to 1 hour from now
    const expiryTime = new Date(Date.now() + 60 * 60 * 1000);

    // Save hashed token and expiry to database
    user.resetToken = hashedToken;
    user.resetTokenExpires = expiryTime;
    await user.save();

    // Construct reset link - in production, use your frontend URL
    const resetLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`;

    // Send reset email (non-blocking)
    EmailService.sendPasswordResetEmail({
      id: user.id,
      name: user.name,
      email: user.email,
      resetLink
    }).catch(err => logger.error('⚠️  Failed to send password reset email:', err.message));

    // Always return same message for security
    res.status(200).json({
      message: 'Se houver uma conta com esse e-mail, enviamos um link para criar uma nova senha.'
    });
  } catch (error) {
    logger.error('Forgot password error:', error);
    res.status(500).json({
      message: 'Erro no servidor. Tente de novo em instantes.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred'
    });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const { token, email, newPassword, confirmPassword } = req.body;

    // Validate all required fields
    if (!token || !email || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message: 'Link incompleto ou senha não informada. Abra de novo o link do e-mail.',
        details: 'Link incompleto ou senha não informada. Abra de novo o link do e-mail.'
      });
    }

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: 'As senhas não coincidem.',
        details: 'As senhas não coincidem.'
      });
    }

    // Validate new password strength
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        message: passwordValidation.message,
        details: passwordValidation.message
      });
    }

    // Validate token is not same as old password (basic security check)
    // (removed illogical check comparing hash token to password)

    // Hash the provided token for comparison with stored hash
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user by email and valid reset token
    const user = await User.findOne({
      where: { 
        email: email.toLowerCase().trim(),
        resetToken: hashedToken
      }
    });

    if (!user) {
      return res.status(400).json({
        message: 'Este link é inválido ou já foi usado. Peça um novo.',
        details: 'Este link é inválido ou já foi usado. Peça um novo.'
      });
    }

    // Check if token has expired
    if (new Date() > user.resetTokenExpires) {
      // Clear expired token
      user.resetToken = null;
      user.resetTokenExpires = null;
      await user.save();

      return res.status(400).json({
        message: 'Este link expirou. Peça um novo.',
        details: 'Este link expirou. Peça um novo.'
      });
    }

    // Hash password explicitamente — User.beforeCreate NÃO dispara em save() (UPDATE);
    // sem este hash o password seria salvo em texto puro.
    user.password = await hashPassword(newPassword);

    // Derruba todas as sessoes abertas. Este e o caso mais critico: quem
    // pede reset de senha frequentemente esta reagindo a um comprometimento,
    // e o token do atacante continuaria valido por ate 2h sem isto.
    user.passwordChangedAt = new Date();

    // Invalidar token imediatamente após uso (prevent token reuse)
    user.resetToken = null;
    user.resetTokenExpires = null;

    await user.save();

    // Send confirmation email (non-blocking)
    EmailService.sendPasswordChangedEmail({
      id: user.id,
      name: user.name,
      email: user.email
    }).catch(err => logger.error('⚠️  Failed to send password changed email:', err.message));

    res.status(200).json({
      message: 'Senha redefinida. Já pode entrar com a nova senha.',
    });
  } catch (error) {
    logger.error('Reset password error:', error);
    res.status(500).json({
      message: 'Erro no servidor. Tente de novo em instantes.',
      error: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred'
    });
  }
};
