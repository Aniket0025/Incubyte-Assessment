const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const bookingController = require('../controllers/booking.controller');
const ticketController = require('../controllers/ticket.controller');

const router = express.Router();

router.use(authenticate);

router.get('/me', bookingController.getMyBookings);
router.get('/:id/tickets', ticketController.getBookingTickets);
router.post('/:id/cancel', bookingController.cancelBooking);

module.exports = router;
