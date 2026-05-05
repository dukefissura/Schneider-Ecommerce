const express = require('express');
const router = express.Router();
const UserController = require('../controllers/UserController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const { loginLimiter, registerLimiter, forgotPasswordLimiter, passwordResetLimiter } = require('../middleware/rateLimiter');

// Public routes com rate limiting
router.post('/register', registerLimiter, UserController.register);
router.post('/login', loginLimiter, UserController.login);
router.get('/verify-email', UserController.verifyEmail);
router.post('/forgot-password', forgotPasswordLimiter, UserController.forgotPassword);
router.post('/reset-password', passwordResetLimiter, UserController.resetPassword);

// Protected routes
router.get('/profile', authenticateToken, UserController.getProfile);
router.put('/profile', authenticateToken, UserController.updateProfile);
router.post('/change-password', authenticateToken, UserController.changePassword);

// Admin routes
router.get('/', authenticateToken, adminOnly, UserController.getAllUsers);
router.delete('/:id', authenticateToken, adminOnly, UserController.deleteUser);
router.patch('/:id/role', authenticateToken, adminOnly, UserController.setUserRole);

module.exports = router;
