const asyncHandler = require('../utils/asyncHandler');
const BookingRepository = require('../repositories/booking.repository');
const EventRepository = require('../repositories/event.repository');
const WaitlistRepository = require('../repositories/waitlist.repository');
const NotificationRepository = require('../repositories/notification.repository');
const TicketRepository = require('../repositories/ticket.repository');
const PaymentRepository = require('../repositories/payment.repository');
const CouponRepository = require('../repositories/coupon.repository');
const WaitlistService = require('../services/waitlist.service');
const TicketService = require('../services/ticket.service');
const PaymentService = require('../services/payment.service');
const CouponService = require('../services/coupon.service');
const BookingService = require('../services/booking.service');

const bookingRepository = new BookingRepository();
const eventRepository = new EventRepository();
const waitlistService = new WaitlistService(
  new WaitlistRepository(),
  new NotificationRepository(),
  eventRepository
);
const ticketService = new TicketService(new TicketRepository(), bookingRepository);
const couponService = new CouponService(new CouponRepository());
const paymentService = new PaymentService(
  new PaymentRepository(),
  eventRepository,
  bookingRepository,
  couponService
);
const bookingService = new BookingService(
  bookingRepository,
  eventRepository,
  waitlistService,
  ticketService,
  paymentService,
  couponService
);

const bookTickets = asyncHandler(async (req, res) => {
  const booking = await bookingService.bookTickets(
    req.user.userId,
    req.params.id,
    req.body.tickets,
    req.body.seatNumbers,
    req.body.paymentId,
    req.body.couponCode
  );
  res.status(201).json({ success: true, data: booking });
});

const getEventSeatMap = asyncHandler(async (req, res) => {
  const seatMap = await bookingService.getEventSeatMap(req.params.id);
  res.status(200).json({ success: true, data: seatMap });
});

const addSeats = asyncHandler(async (req, res) => {
  const updatedEvent = await bookingService.addSeats(req.params.id, req.body.seats);
  res.status(200).json({ success: true, data: updatedEvent });
});

const getMyBookings = asyncHandler(async (req, res) => {
  const bookings = await bookingService.getMyBookings(req.user.userId);
  res.status(200).json({ success: true, data: bookings });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(req.params.id, req.user.userId);
  res.status(200).json({ success: true, data: booking });
});

module.exports = {
  bookTickets,
  getEventSeatMap,
  addSeats,
  getMyBookings,
  cancelBooking,
};
