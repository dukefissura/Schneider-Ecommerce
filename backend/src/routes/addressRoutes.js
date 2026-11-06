const express = require('express');
const AddressController = require('../controllers/AddressController');
const { authenticateToken } = require('../middleware/auth');
const { validar } = require('../middleware/validar');
const E = require('./esquemas');

const router = express.Router();

router.post('/', authenticateToken, validar(E.endereco), AddressController.createAddress);
router.get('/', authenticateToken, AddressController.getAddresses);
router.get('/:id', authenticateToken, AddressController.getAddress);
router.put('/:id', authenticateToken, validar(E.endereco), AddressController.updateAddress);
router.delete('/:id', authenticateToken, AddressController.deleteAddress);
router.patch('/:id/set-default', authenticateToken, AddressController.setDefaultAddress);

module.exports = router;
