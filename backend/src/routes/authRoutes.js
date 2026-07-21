const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');

router.get('/google', AuthController.redirectGoogle);
router.get('/google/callback', AuthController.googleCallback);
router.get('/facebook', AuthController.redirectFacebook);
router.get('/facebook/callback', AuthController.facebookCallback);
// Troca o codigo de uso unico (emitido no redirect social) pelo JWT real
router.post('/exchange', AuthController.exchangeCode);

module.exports = router;
