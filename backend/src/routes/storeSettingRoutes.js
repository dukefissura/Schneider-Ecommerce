const express = require('express');
const router = express.Router();
const StoreSettingController = require('../controllers/StoreSettingController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const cachePublico = require('../middleware/cachePublico');

router.get('/', cachePublico(), StoreSettingController.getSettings); // public read for frontend use
router.put('/', authenticateToken, adminOnly, StoreSettingController.updateSettings);

module.exports = router;
