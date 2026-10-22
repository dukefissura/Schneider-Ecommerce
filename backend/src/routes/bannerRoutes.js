const express = require('express');
const router = express.Router();
const BannerController = require('../controllers/BannerController');
const { authenticateToken, adminOnly, optionalAuth } = require('../middleware/auth');
const cachePublico = require('../middleware/cachePublico');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

// optionalAuth: o controller mostra os desligados ao admin, mas sem este
// middleware o req.user nunca existia — banner desligado sumia do admin.
router.get('/', cachePublico(), optionalAuth, BannerController.getBanners);
router.post('/', authenticateToken, adminOnly, validar(E.banner(true)), BannerController.createBanner);
router.put('/:id', authenticateToken, adminOnly, validar(E.banner(false)), BannerController.updateBanner);
router.delete('/:id', authenticateToken, adminOnly, BannerController.deleteBanner);

module.exports = router;
