const express = require('express');
const ReviewController = require('../controllers/ReviewController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

const router = express.Router();

router.post('/', authenticateToken, validar(E.avaliacao), ReviewController.createReview);
router.get('/product/:productId', ReviewController.getProductReviews);
router.get('/product/:productId/stats', ReviewController.getReviewStats);
router.put('/:id', authenticateToken, validar(E.edicaoDeAvaliacao), ReviewController.updateReview);
router.delete('/:id', authenticateToken, ReviewController.deleteReview);
router.post('/:id/helpful', authenticateToken, ReviewController.markHelpful);

// Admin
router.get('/', authenticateToken, adminOnly, ReviewController.getAllReviews);
router.patch('/:id/approval', authenticateToken, adminOnly, validar(E.publicacao), ReviewController.setApproval);

module.exports = router;
