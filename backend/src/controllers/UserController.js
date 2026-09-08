const crypto = require('crypto');
const { hashPassword } = require('../utils/passwordHash');
const { User, RevokedToken } = require('../models');
const EmailService = require('../services/EmailService');
const { validatePassword } = require('../utils/passwordValidator');
const generateToken = require('../utils/generateToken');
const { anonymizeUser } = require('../services/PrivacyService');

exports.register = async (req, res) => {
  try {
    const { name, email, password, phone, cpf } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        message: 'Validation error',
        details: 'Name, email, and password are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: 'Validation error',
        details: 'Invalid email format'
      });
    }

    // Validate password strength
    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        message: 'Validation error',
        details: passwordValidation.message
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      return res.status(400).json({ message: 'Email already registered' });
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
        return res.status(400).json({ message: 'CPF already registered' });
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
      console.error('⚠️  Failed to send verification email:', err.message);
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
    console.error('Registration error:', error);
    res.status(500).json({
      message: 'Server error',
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
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isValidPassword = await user.validPassword(password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isEmailVerified =
      user.emailVerified === true ||
      user.emailVerified === 1 ||
      user.emailVerified === '1';

    if (!isEmailVerified) {
      return res.status(403).json({
        message: 'Please verify your email before logging in.',
      });
    }

    const token = generateToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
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
    console.error('Logout error:', error);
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
      return res.status(404).json({ message: 'User not found' });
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
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { name, phone, cpf } = req.body;

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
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
        return res.status(400).json({ message: 'CPF already registered' });
      }
      user.cpf = cleanCPF;
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully',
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
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Validar entrada
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ message: 'Current password and new password are required' });
    }

    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({ message: passwordValidation.message });
    }

    const user = await User.findByPk(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verificar senha atual
    const isValidPassword = await user.validPassword(currentPassword);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Current password is incorrect' });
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

    res.json({ message: 'Password changed successfully', token });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 50));
    const offset = (page - 1) * limit;

    const { count, rows } = await User.findAndCountAll({
      attributes: { exclude: ['password', 'emailVerifyToken', 'emailVerifyExpires', 'resetToken', 'resetTokenExpires'] },
      order: [['createdAt', 'DESC']],
      limit,
      offset,
    });

    res.json({ total: count, page, pages: Math.ceil(count / limit), data: rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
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
        return res.status(404).json({ message: 'User not found' });
      }
      if (resultado.motivo === 'ultimo_admin') {
        return res.status(409).json({ message: 'Não é possível remover o único administrador da loja.' });
      }
    }

    res.json({ message: 'Dados pessoais removidos. Pedidos foram preservados por obrigação legal.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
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
    console.error('Erro ao excluir a própria conta:', error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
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
    console.error(error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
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
      .catch(err => console.error('⚠️  Failed to send welcome email:', err.message));

    const jwtToken = generateToken(user);

    res.json({
      message: 'E-mail verificado com sucesso!',
      token: jwtToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    console.error('Verify email error:', error);
    res.status(500).json({ message: 'Server error', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validate email provided
    if (!email) {
      return res.status(400).json({
        message: 'Validation error',
        details: 'Email is required'
      });
    }

    // Find user by email
    const user = await User.findOne({ where: { email: email.toLowerCase().trim() } });
    if (!user) {
      // For security, don't reveal if email exists
      return res.status(200).json({
        message: 'If an account with that email exists, a password reset link has been sent'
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
    }).catch(err => console.error('⚠️  Failed to send password reset email:', err.message));

    // Always return same message for security
    res.status(200).json({
      message: 'If an account with that email exists, a password reset link has been sent'
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      message: 'Server error',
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
        message: 'Validation error',
        details: 'Token, email, new password, and password confirmation are required'
      });
    }

    // Validate passwords match
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: 'Validation error',
        details: 'Passwords do not match'
      });
    }

    // Validate new password strength
    const passwordValidation = validatePassword(newPassword);
    if (!passwordValidation.valid) {
      return res.status(400).json({
        message: 'Validation error',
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
        message: 'Invalid reset link',
        details: 'The reset link is invalid or has been used already'
      });
    }

    // Check if token has expired
    if (new Date() > user.resetTokenExpires) {
      // Clear expired token
      user.resetToken = null;
      user.resetTokenExpires = null;
      await user.save();

      return res.status(400).json({
        message: 'Expired reset link',
        details: 'The reset link has expired. Please request a new one.'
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
    }).catch(err => console.error('⚠️  Failed to send password changed email:', err.message));

    res.status(200).json({
      message: 'Password reset successfully. You can now login with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      message: 'Server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'An error occurred'
    });
  }
};
