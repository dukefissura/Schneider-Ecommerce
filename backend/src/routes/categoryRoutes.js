const express = require('express');
const router = express.Router();
const CategoryController = require('../controllers/CategoryController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const cachePublico = require('../middleware/cachePublico');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

// Public routes
router.get('/', cachePublico(), CategoryController.getAllCategories);
router.get('/:id', cachePublico(), CategoryController.getCategoryById);

// Admin routes
router.post('/', authenticateToken, adminOnly, validar(E.categoria(true)), CategoryController.createCategory);
router.put('/:id', authenticateToken, adminOnly, validar(E.categoria(false)), CategoryController.updateCategory);
router.delete('/:id', authenticateToken, adminOnly, CategoryController.deleteCategory);

module.exports = router;
