const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { validateSimulatePaymentBody } = require('../validators/payment.validator');
const paymentController = require('../controllers/payment.controller');

const router = express.Router();

router.use(authenticate);

router.post('/simulate', validate(validateSimulatePaymentBody), paymentController.simulatePayment);
router.get('/me', paymentController.getMyPayments);

module.exports = router;
