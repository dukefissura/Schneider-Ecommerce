const express = require('express');
const router = express.Router();
const UploadController = require('../controllers/UploadController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Admin upload — allow up to 10MB for base64 image data URIs (a 5MB image ~6.7MB in base64)
router.post('/image', authenticateToken, adminOnly, express.json({ limit: '10mb' }), UploadController.uploadImage);

module.exports = router;
