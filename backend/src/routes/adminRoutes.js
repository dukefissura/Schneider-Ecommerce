const express = require('express');
const AdminSearchController = require('../controllers/AdminSearchController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

const router = express.Router();

router.get('/search', authenticateToken, adminOnly, AdminSearchController.buscar);

module.exports = router;
