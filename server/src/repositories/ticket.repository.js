const Ticket = require('../models/Ticket');

/**
 * Data access layer for issued QR digital tickets.
 */
class TicketRepository {
  async createMany(docs) {
    return Ticket.insertMany(docs);
  }

  async findByBooking(bookingId) {
    return Ticket.find({ booking: bookingId })
      .populate('event', 'eventCode name venue category dateTime ticketPrice')
      .populate('user', 'name email')
      .sort({ createdAt: 1 });
  }

  async findByCodeOrToken(codeOrToken) {
    const trimmed = codeOrToken.trim();
    const upper = trimmed.toUpperCase();
    return Ticket.findOne({
      $or: [{ qrToken: trimmed }, { ticketCode: upper }],
    })
      .populate('event', 'eventCode name venue category dateTime ticketPrice')
      .populate('user', 'name email')
      .populate('checkedInBy', 'name email');
  }

  async markCheckedInIfValid(ticketId, adminUserId) {
    return Ticket.findOneAndUpdate(
      { _id: ticketId, status: 'valid' },
      { status: 'checked_in', checkedInAt: new Date(), checkedInBy: adminUserId },
      { returnDocument: 'after' }
    )
      .populate('event', 'eventCode name venue category dateTime ticketPrice')
      .populate('user', 'name email')
      .populate('checkedInBy', 'name email');
  }

  async hasCheckedInTickets(bookingId) {
    const count = await Ticket.countDocuments({
      booking: bookingId,
      status: 'checked_in',
    });
    return count > 0;
  }

  async cancelByBooking(bookingId) {
    await Ticket.updateMany(
      { booking: bookingId, status: 'valid' },
      { status: 'cancelled' }
    );
  }

  async findByEvent(eventId) {
    return Ticket.find({ event: eventId })
      .populate('user', 'name email')
      .populate('checkedInBy', 'name email')
      .sort({ createdAt: 1 });
  }
}

module.exports = TicketRepository;
