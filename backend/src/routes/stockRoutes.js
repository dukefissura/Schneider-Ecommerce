const express = require('express');
const router = express.Router();
const StockController = require('../controllers/StockController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

router.get('/', authenticateToken, adminOnly, StockController.getStock);
router.post('/adjust', authenticateToken, adminOnly, StockController.adjustStock);
router.get('/movements', authenticateToken, adminOnly, StockController.getMovements);

module.exports = router;
