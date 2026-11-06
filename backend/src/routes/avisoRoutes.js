const express = require('express');
const router = express.Router();
const AvisoDeEstoqueController = require('../controllers/AvisoDeEstoqueController');

router.delete('/:token', AvisoDeEstoqueController.cancelar);

module.exports = router;
