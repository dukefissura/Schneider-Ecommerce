const express = require('express');
const router = express.Router();
const BannerController = require('../controllers/BannerController');
const { authenticateToken, adminOnly, optionalAuth } = require('../middleware/auth');
const cachePublico = require('../middleware/cachePublico');

// optionalAuth: o controller mostra os desligados ao admin, mas sem este
// middleware o req.user nunca existia — banner desligado sumia do admin.
router.get('/', cachePublico(), optionalAuth, BannerController.getBanners);
router.post('/', authenticateToken, adminOnly, BannerController.createBanner);
router.put('/:id', authenticateToken, adminOnly, BannerController.updateBanner);
router.delete('/:id', authenticateToken, adminOnly, BannerController.deleteBanner);

module.exports = router;
