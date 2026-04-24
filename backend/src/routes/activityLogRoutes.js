const express = require('express');
const router = express.Router();
const ActivityLogController = require('../controllers/ActivityLogController');
const { authenticateToken, adminOnly } = require('../middleware/auth');

router.get('/', authenticateToken, adminOnly, ActivityLogController.getLogs);

module.exports = router;
