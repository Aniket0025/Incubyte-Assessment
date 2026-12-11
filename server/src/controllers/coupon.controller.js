const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const CouponRepository = require('../repositories/coupon.repository');
const EventRepository = require('../repositories/event.repository');
const CouponService = require('../services/coupon.service');

const couponService = new CouponService(new CouponRepository());
const eventRepository = new EventRepository();

const createCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.createCoupon(req.user.userId, req.body);
  res.status(201).json({ success: true, data: coupon });
});

const listCoupons = asyncHandler(async (req, res) => {
  const coupons = await couponService.listCoupons();
  res.status(200).json({ success: true, data: coupons });
});

const listActiveCoupons = asyncHandler(async (req, res) => {
  const coupons = await couponService.listActivePublicCoupons(req.user?.userId || null);
  res.status(200).json({ success: true, data: coupons });
});

const updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await couponService.updateCoupon(req.params.id, req.body);
  res.status(200).json({ success: true, data: coupon });
});

const toggleCouponStatus = asyncHandler(async (req, res) => {
  const coupon = await couponService.toggleCouponStatus(req.params.id, req.body?.isActive);
  res.status(200).json({ success: true, data: coupon });
});

const deleteCoupon = asyncHandler(async (req, res) => {
  await couponService.deleteCoupon(req.params.id);
  res.status(200).json({ success: true, data: { deleted: true } });
});

const validateCoupon = asyncHandler(async (req, res) => {
  const { code, eventId, tickets, seatNumbers } = req.body;
  const event = await eventRepository.findById(eventId);
  if (!event) {
    throw new AppError('Event not found', 404);
  }
  if (new Date(event.dateTime) <= new Date()) {
    throw new AppError('Cannot apply a coupon to an event that has already started', 400);
  }

  const count = Array.isArray(seatNumbers) && seatNumbers.length > 0 ? seatNumbers.length : tickets;
  const subtotal = Number((event.ticketPrice * count).toFixed(2));
  const calculation = await couponService.validateAndCalculateDiscount({
    code,
    userId: req.user.userId,
    event,
    subtotal,
    ticketCount: count,
  });

  res.status(200).json({
    success: true,
    data: {
      couponCode: calculation.couponCode,
      discountType: calculation.discountType,
      discountValue: calculation.discountValue,
      description: calculation.description,
      subtotal: calculation.subtotal,
      discountAmount: calculation.discountAmount,
      finalTotal: calculation.finalTotal,
    },
  });
});

module.exports = {
  createCoupon,
  updateCoupon,
  listCoupons,
  listActiveCoupons,
  toggleCouponStatus,
  deleteCoupon,
  validateCoupon,
};
