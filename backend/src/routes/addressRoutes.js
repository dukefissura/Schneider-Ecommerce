const express = require('express');
const AddressController = require('../controllers/AddressController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

router.post('/', authenticateToken, AddressController.createAddress);
router.get('/', authenticateToken, AddressController.getAddresses);
router.get('/:id', authenticateToken, AddressController.getAddress);
router.put('/:id', authenticateToken, AddressController.updateAddress);
router.delete('/:id', authenticateToken, AddressController.deleteAddress);
router.patch('/:id/set-default', authenticateToken, AddressController.setDefaultAddress);

module.exports = router;
