const express = require('express');
const CartController = require('../controllers/CartController');
const { authenticateToken } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

const router = express.Router();

// O carrinho e sempre o do usuario do token: nenhuma rota recebe userId.
router.get('/', authenticateToken, CartController.getCart);
router.put('/', authenticateToken, validar(E.carrinho), CartController.replaceCart);
// Publica: so le o catalogo para a lista enviada, nao grava nada.
router.post('/preview', validar(E.carrinho), CartController.previewCart);

module.exports = router;
