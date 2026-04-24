const express = require('express');
const router = express.Router();
const UploadController = require('../controllers/UploadController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Admin upload
router.post('/image', authenticateToken, adminOnly, UploadController.uploadImage);

module.exports = router;
