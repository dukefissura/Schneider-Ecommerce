const express = require('express');
const router = express.Router();
const ReportController = require('../controllers/ReportController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Admin routes
router.get('/painel', authenticateToken, adminOnly, ReportController.getPainel);
router.get('/dashboard', authenticateToken, adminOnly, ReportController.getDashboardStats);
router.get('/sales', authenticateToken, adminOnly, ReportController.getSalesReport);
router.get('/top-products', authenticateToken, adminOnly, ReportController.getTopProducts);
router.get('/customers', authenticateToken, adminOnly, ReportController.getCustomersReport);

module.exports = router;
