const asyncHandler = require('../utils/asyncHandler');
const TicketRepository = require('../repositories/ticket.repository');
const BookingRepository = require('../repositories/booking.repository');
const EventRepository = require('../repositories/event.repository');
const TicketService = require('../services/ticket.service');

const ticketService = new TicketService(
  new TicketRepository(),
  new BookingRepository(),
  new EventRepository()
);

const getBookingTickets = asyncHandler(async (req, res) => {
  const tickets = await ticketService.getBookingTickets(req.params.id, {
    userId: req.user.userId,
    role: req.user.role,
  });
  res.status(200).json({ success: true, data: tickets });
});

const verifyTicket = asyncHandler(async (req, res) => {
  const ticket = await ticketService.verifyTicket(req.body.code, req.user.userId);
  res.status(200).json({ success: true, data: ticket });
});

const getEventGateSeatMap = asyncHandler(async (req, res) => {
  const gateMap = await ticketService.getEventGateSeatMap(req.params.eventId);
  res.status(200).json({ success: true, data: gateMap });
});

module.exports = {
  getBookingTickets,
  verifyTicket,
  getEventGateSeatMap,
};
