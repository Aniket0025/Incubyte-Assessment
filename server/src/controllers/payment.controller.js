const asyncHandler = require('../utils/asyncHandler');
const PaymentRepository = require('../repositories/payment.repository');
const EventRepository = require('../repositories/event.repository');
const BookingRepository = require('../repositories/booking.repository');
const CouponRepository = require('../repositories/coupon.repository');
const CouponService = require('../services/coupon.service');
const PaymentService = require('../services/payment.service');

const paymentService = new PaymentService(
  new PaymentRepository(),
  new EventRepository(),
  new BookingRepository(),
  new CouponService(new CouponRepository())
);

const simulatePayment = asyncHandler(async (req, res) => {
  const payment = await paymentService.simulatePayment(req.user.userId, req.body);
  res.status(201).json({ success: true, data: payment });
});

const getMyPayments = asyncHandler(async (req, res) => {
  const payments = await paymentService.getMyPayments(req.user.userId);
  res.status(200).json({ success: true, data: payments });
});

module.exports = { simulatePayment, getMyPayments };
