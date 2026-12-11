const express = require('express');
const authRoutes = require('./auth.routes');
const eventRoutes = require('./event.routes');
const bookingRoutes = require('./booking.routes');
const preferenceRoutes = require('./preference.routes');
const reviewRoutes = require('./review.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  res.status(200).json({ success: true, status: 'ok' });
});

router.use('/auth', authRoutes);
router.use('/events', eventRoutes);
router.use('/bookings', bookingRoutes);
router.use('/preferences', preferenceRoutes);
router.use('/reviews', reviewRoutes);

module.exports = router;
