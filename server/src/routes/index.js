const express = require('express');
const authRoutes = require('./auth.routes');
const eventRoutes = require('./event.routes');
const bookingRoutes = require('./booking.routes');
const preferenceRoutes = require('./preference.routes');
const reviewRoutes = require('./review.routes');
const waitlistRoutes = require('./waitlist.routes');
const notificationRoutes = require('./notification.routes');
const ticketRoutes = require('./ticket.routes');
const adminRoutes = require('./admin.routes');
const paymentRoutes = require('./payment.routes');
const couponRoutes = require('./coupon.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/events', eventRoutes);
router.use('/bookings', bookingRoutes);
router.use('/preferences', preferenceRoutes);
router.use('/reviews', reviewRoutes);
router.use('/waitlist', waitlistRoutes);
router.use('/notifications', notificationRoutes);
router.use('/tickets', ticketRoutes);
router.use('/admin', adminRoutes);
router.use('/payments', paymentRoutes);
router.use('/coupons', couponRoutes);

module.exports = router;
