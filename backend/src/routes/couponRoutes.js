const express = require('express');
const CouponController = require('../controllers/CouponController');
const { authenticateToken } = require('../middleware/auth');
const { adminOnly } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

const router = express.Router();

// Requires authentication to prevent coupon enumeration
router.post('/validate', authenticateToken, validar(E.validarCupom), CouponController.validateCoupon);

// Admin routes
router.get('/', authenticateToken, adminOnly, CouponController.getCoupons);
router.post('/', authenticateToken, adminOnly, validar(E.cupomNovo), CouponController.createCoupon);
router.put('/:id', authenticateToken, adminOnly, validar(E.cupomEdicao), CouponController.updateCoupon);
router.delete('/:id', authenticateToken, adminOnly, CouponController.deleteCoupon);
router.patch('/:id/use', authenticateToken, adminOnly, CouponController.incrementCouponUse);

module.exports = router;
