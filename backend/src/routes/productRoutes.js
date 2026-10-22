const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/ProductController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const cachePublico = require('../middleware/cachePublico');
const { avisoLimiter } = require('../middleware/rateLimiter');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

// Public routes
router.get('/', cachePublico(), ProductController.getAllProducts);
// Literal antes de /:id, senao o Express casa "suggest" como id.
router.get('/suggest', cachePublico(), ProductController.suggestProducts);
// Admin, tambem literais (antes de /:id).
router.get('/admin', authenticateToken, adminOnly, ProductController.adminList);
router.get('/admin/export.csv', authenticateToken, adminOnly, ProductController.exportCsv);
router.post('/bulk', authenticateToken, adminOnly, ProductController.bulkUpdate);
router.post('/import', authenticateToken, adminOnly, ProductController.importCsv);
router.get('/:id', cachePublico(), ProductController.getProductById);
router.post('/:id/aviso', avisoLimiter, validar(E.aviso), require('../controllers/AvisoDeEstoqueController').inscrever);

// Admin routes
router.post('/', authenticateToken, adminOnly, validar(E.produtoNovo), ProductController.createProduct);
router.put('/:id', authenticateToken, adminOnly, validar(E.produtoEdicao), ProductController.updateProduct);
router.delete('/:id', authenticateToken, adminOnly, ProductController.deleteProduct);
router.post('/:id/duplicate', authenticateToken, adminOnly, ProductController.duplicateProduct);

module.exports = router;
