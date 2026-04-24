const express = require('express');
const router = express.Router();
const AuthController = require('../controllers/AuthController');

router.get('/google', AuthController.redirectGoogle);
router.get('/google/callback', AuthController.googleCallback);
router.get('/facebook', AuthController.redirectFacebook);
router.get('/facebook/callback', AuthController.facebookCallback);

module.exports = router;
