const express = require('express');
const router = express.Router();
const BannerController = require('../controllers/BannerController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

router.get('/', BannerController.getBanners);
router.post('/', authenticateToken, adminOnly, BannerController.createBanner);
router.put('/:id', authenticateToken, adminOnly, BannerController.updateBanner);
router.delete('/:id', authenticateToken, adminOnly, BannerController.deleteBanner);

module.exports = router;
