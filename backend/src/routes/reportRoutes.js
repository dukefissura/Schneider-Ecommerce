const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/ReportController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Admin routes
router.get('/painel', authenticateToken, adminOnly, ReportController.getPainel);
router.get('/relatorio', authenticateToken, adminOnly, ReportController.getRelatorio);

module.exports = router;
