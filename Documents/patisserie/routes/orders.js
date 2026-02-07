const express = require('express');
const orderController = require('../controllers/orderController');
const auth = require('../middleware/auth');

const router = express.Router();

// Routes protégées (clients)
router.post('/', auth.verify, orderController.createOrder);
router.get('/', auth.verify, orderController.getMyOrders);
router.get('/:id', auth.verify, orderController.getOrderById);
router.put('/:id/cancel', auth.verify, orderController.cancelOrder);

module.exports = router;
