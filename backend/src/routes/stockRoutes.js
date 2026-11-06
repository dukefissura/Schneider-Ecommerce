const express = require('express');
const router = express.Router();
const StockController = require('../controllers/StockController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

router.get('/', authenticateToken, adminOnly, StockController.getStock);
router.post('/adjust', authenticateToken, adminOnly, validar(E.ajusteDeEstoque), StockController.adjustStock);
router.get('/movements', authenticateToken, adminOnly, StockController.getMovements);
router.patch('/:id/min', authenticateToken, adminOnly, validar(E.estoqueMinimo), StockController.setMinStock);

module.exports = router;
