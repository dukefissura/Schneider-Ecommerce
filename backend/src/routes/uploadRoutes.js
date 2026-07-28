const express = require('express');
const router = express.Router();
const UploadController = require('../controllers/UploadController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

// Admin upload. O limite de 10MB para data URIs base64 e aplicado em
// server.js (`app.use('/api/upload', express.json({ limit: '10mb' }))`),
// montado antes do parser global de 2MB — declarar o limite aqui nao teria
// efeito, pois o corpo ja teria sido consumido pelo parser anterior.
router.post('/image', authenticateToken, adminOnly, UploadController.uploadImage);

module.exports = router;
