const express = require('express');
const router = express.Router();
const UserController = require('../controllers/UserController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const {
  loginLimiterByIP,
  loginLimiterByAccount,
  registerLimiter,
  forgotPasswordLimiter,
  passwordResetLimiterByIP,
  passwordResetLimiter,
} = require('../middleware/rateLimiter');

// Public routes com rate limiting
router.post('/register', registerLimiter, UserController.register);
// Login protegido por DOIS limitadores: por IP (pega spray contra varias
// contas) e por conta (pega brute force distribuido contra uma conta so).
router.post('/login', loginLimiterByIP, loginLimiterByAccount, UserController.login);
router.get('/verify-email', UserController.verifyEmail);
router.post('/forgot-password', passwordResetLimiterByIP, forgotPasswordLimiter, UserController.forgotPassword);
router.post('/reset-password', passwordResetLimiterByIP, passwordResetLimiter, UserController.resetPassword);

// Protected routes
router.get('/profile', authenticateToken, UserController.getProfile);
router.put('/profile', authenticateToken, UserController.updateProfile);
router.post('/change-password', authenticateToken, UserController.changePassword);
router.post('/logout', authenticateToken, UserController.logout);
// Exclusao pelo proprio titular (LGPD art. 18). Precisa vir ANTES de
// `/:id`, senao o Express casa esta URL com aquela rota, tratando "me" como
// id — e ela e adminOnly, entao o cliente levaria 403 em vez de excluir.
router.delete('/me', authenticateToken, UserController.deleteMyAccount);

// Admin routes
router.get('/', authenticateToken, adminOnly, UserController.getAllUsers);
router.delete('/:id', authenticateToken, adminOnly, UserController.deleteUser);
router.patch('/:id/role', authenticateToken, adminOnly, UserController.setUserRole);

module.exports = router;
