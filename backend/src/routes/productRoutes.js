const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/ProductController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Public routes
router.get('/', ProductController.getAllProducts);
// Literal antes de /:id, senao o Express casa "suggest" como id.
router.get('/suggest', ProductController.suggestProducts);
// Admin, tambem literais (antes de /:id).
router.get('/admin', authenticateToken, adminOnly, ProductController.adminList);
router.get('/admin/export.csv', authenticateToken, adminOnly, ProductController.exportCsv);
router.post('/bulk', authenticateToken, adminOnly, ProductController.bulkUpdate);
router.post('/import', authenticateToken, adminOnly, ProductController.importCsv);
router.get('/:id', ProductController.getProductById);

// Admin routes
router.post('/', authenticateToken, adminOnly, ProductController.createProduct);
router.put('/:id', authenticateToken, adminOnly, ProductController.updateProduct);
router.delete('/:id', authenticateToken, adminOnly, ProductController.deleteProduct);
router.post('/:id/duplicate', authenticateToken, adminOnly, ProductController.duplicateProduct);

module.exports = router;
