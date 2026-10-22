const express = require('express');
const router = express.Router();
const CategoryController = require('../controllers/CategoryController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const cachePublico = require('../middleware/cachePublico');

// Public routes
router.get('/', cachePublico(), CategoryController.getAllCategories);
router.get('/:id', cachePublico(), CategoryController.getCategoryById);

// Admin routes
router.post('/', authenticateToken, adminOnly, CategoryController.createCategory);
router.put('/:id', authenticateToken, adminOnly, CategoryController.updateCategory);
router.delete('/:id', authenticateToken, adminOnly, CategoryController.deleteCategory);

module.exports = router;
