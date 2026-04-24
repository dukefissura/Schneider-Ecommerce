const express = require('express');
const ShippingController = require('../controllers/ShippingController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

const router = express.Router();

// Public: calculate shipping for a cart
router.post('/calculate', ShippingController.calculate);

// Admin: settings
router.get('/settings', authenticateToken, adminOnly, ShippingController.getSettings);
router.put('/settings', authenticateToken, adminOnly, ShippingController.updateSettings);

// Admin: zones CRUD
router.get('/zones', authenticateToken, adminOnly, ShippingController.getZones);
router.post('/zones', authenticateToken, adminOnly, ShippingController.createZone);
router.put('/zones/:id', authenticateToken, adminOnly, ShippingController.updateZone);
router.delete('/zones/:id', authenticateToken, adminOnly, ShippingController.deleteZone);

module.exports = router;
