const express = require('express');
const CouponController = require('../controllers/CouponController');
const { authenticateToken } = require('../middleware/auth');
const { adminOnly } = require('../middleware/auth');

const router = express.Router();

// Requires authentication to prevent coupon enumeration
router.post('/validate', authenticateToken, CouponController.validateCoupon);

// Admin routes
router.get('/', authenticateToken, adminOnly, CouponController.getCoupons);
router.post('/', authenticateToken, adminOnly, CouponController.createCoupon);
router.put('/:id', authenticateToken, adminOnly, CouponController.updateCoupon);
router.delete('/:id', authenticateToken, adminOnly, CouponController.deleteCoupon);
router.patch('/:id/use', authenticateToken, adminOnly, CouponController.incrementCouponUse);

module.exports = router;
