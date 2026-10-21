const express = require('express');
const router = express.Router();
const ProductController = require('../controllers/ProductController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Public routes
router.get('/', ProductController.getAllProducts);
// Literal antes de /:id, senao o Express casa "suggest" como id.
router.get('/suggest', ProductController.suggestProducts);
router.get('/:id', ProductController.getProductById);

// Admin routes
router.post('/', authenticateToken, adminOnly, ProductController.createProduct);
router.put('/:id', authenticateToken, adminOnly, ProductController.updateProduct);
router.delete('/:id', authenticateToken, adminOnly, ProductController.deleteProduct);

module.exports = router;
