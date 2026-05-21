const express = require('express');
const ReviewController = require('../controllers/ReviewController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateToken, ReviewController.createReview);
router.get('/product/:productId', ReviewController.getProductReviews);
router.get('/product/:productId/stats', ReviewController.getReviewStats);
router.put('/:id', authenticateToken, ReviewController.updateReview);
router.delete('/:id', authenticateToken, ReviewController.deleteReview);
router.post('/:id/helpful', authenticateToken, ReviewController.markHelpful);

// Admin
router.get('/', authenticateToken, adminOnly, ReviewController.getAllReviews);
router.patch('/:id/approval', authenticateToken, adminOnly, ReviewController.setApproval);

module.exports = router;
