const asyncHandler = require('../utils/asyncHandler');
const TicketRepository = require('../repositories/ticket.repository');
const BookingRepository = require('../repositories/booking.repository');
const TicketService = require('../services/ticket.service');

const ticketService = new TicketService(new TicketRepository(), new BookingRepository());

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

module.exports = {
  getBookingTickets,
  verifyTicket,
};
