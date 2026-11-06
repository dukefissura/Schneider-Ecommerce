const express = require('express');
const ShippingController = require('../controllers/ShippingController');
const { authenticateToken, adminOnly } = require('../middleware/auth');
const { cepLimiter } = require('../middleware/rateLimiter');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

const router = express.Router();

// Public: calculate shipping for a cart
router.post('/calculate', validar(E.cotacao), ShippingController.calculate);

// Public: opcoes de entrega com o custo real do pedido (produto, carrinho, checkout)
router.post('/quote', validar(E.cotacao), ShippingController.quote);

// Public: endereco pelo CEP (ViaCEP consultado pelo servidor)
router.get('/cep/:cep', cepLimiter, ShippingController.consultarCep);

// Public: list active checkout shipping methods
router.get('/methods', ShippingController.getCheckoutMethods);

// Admin: settings
router.get('/settings', authenticateToken, adminOnly, ShippingController.getSettings);
router.put('/settings', authenticateToken, adminOnly, validar(E.freteGratis), ShippingController.updateSettings);

// Admin: checkout shipping methods CRUD
router.get('/methods/all', authenticateToken, adminOnly, ShippingController.getAllCheckoutMethods);
router.post('/methods', authenticateToken, adminOnly, validar(E.metodoNovo), ShippingController.createCheckoutMethod);
router.put('/methods/:id', authenticateToken, adminOnly, validar(E.metodoEdicao), ShippingController.updateCheckoutMethod);
router.delete('/methods/:id', authenticateToken, adminOnly, ShippingController.deleteCheckoutMethod);

// Admin: zones CRUD
router.get('/zones', authenticateToken, adminOnly, ShippingController.getZones);
router.post('/zones', authenticateToken, adminOnly, ShippingController.createZone);
router.put('/zones/:id', authenticateToken, adminOnly, ShippingController.updateZone);
router.delete('/zones/:id', authenticateToken, adminOnly, ShippingController.deleteZone);

module.exports = router;
