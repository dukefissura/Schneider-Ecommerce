const express = require('express');
const FavoriteController = require('../controllers/FavoriteController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateToken, FavoriteController.addToFavorites);
router.delete('/:productId', authenticateToken, FavoriteController.removeFromFavorites);
router.get('/', authenticateToken, FavoriteController.getFavorites);
router.get('/:productId/check', authenticateToken, FavoriteController.checkIsFavorite);

module.exports = router;
