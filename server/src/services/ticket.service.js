const crypto = require('crypto');
const QRCode = require('qrcode');
const env = require('../config/env');
const AppError = require('../utils/AppError');

/**
 * Business logic for issuing tamper-evident QR digital tickets and gate verification.
 */
class TicketService {
  /**
   * @param {import('../repositories/ticket.repository')} ticketRepository
   * @param {import('../repositories/booking.repository')} bookingRepository
   */
  constructor(ticketRepository, bookingRepository) {
    this.ticketRepository = ticketRepository;
    this.bookingRepository = bookingRepository;
  }

  generateTicketCode() {
    const randomHex = crypto.randomBytes(4).toString('hex').toUpperCase();
    return `TKT-${randomHex}`;
  }

  generateQrToken(ticketCode, bookingId, eventId) {
    const nonce = crypto.randomBytes(8).toString('hex');
    const payload = `${ticketCode}.${bookingId}.${eventId}.${nonce}`;
    const signature = crypto
      .createHmac('sha256', env.jwtSecret)
      .update(payload)
      .digest('hex')
      .slice(0, 24);
    return `${payload}.${signature}`;
  }

  /**
   * Issue one unique QR digital ticket per seat/ticket in a confirmed booking.
   * @param {object} booking
   * @param {object} event
   * @param {string} userId
   * @returns {Promise<object[]>}
   */
  async issueTicketsForBooking(booking, event, userId) {
    const count = booking.tickets || 1;
    const seatNumbers = Array.isArray(booking.seatNumbers) ? booking.seatNumbers : [];

    const docs = await Promise.all(
      Array.from({ length: count }, async (_, idx) => {
        const ticketCode = this.generateTicketCode();
        const qrToken = this.generateQrToken(
          ticketCode,
          booking._id.toString(),
          event._id.toString()
        );
        const qrCodeDataUrl = await QRCode.toDataURL(qrToken, {
          width: 240,
          margin: 2,
          color: { dark: '#181615', light: '#FFFFFF' },
        });

        return {
          booking: booking._id,
          event: event._id,
          user: userId,
          ticketCode,
          qrToken,
          qrCodeDataUrl,
          seatNumber: seatNumbers[idx] || `GA-${idx + 1}`,
          status: 'valid',
        };
      })
    );

    return this.ticketRepository.createMany(docs);
  }

  /**
   * Retrieve all digital tickets belonging to a booking (owner or Admin).
   * @param {string} bookingId
   * @param {{ userId: string, role: string }} actor
   */
  async getBookingTickets(bookingId, actor) {
    const booking = await this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    const ownerId = booking.user._id ? booking.user._id.toString() : booking.user.toString();
    if (ownerId !== actor.userId.toString() && actor.role !== 'admin') {
      throw new AppError('Forbidden: you can only view your own digital tickets', 403);
    }

    return this.ticketRepository.findByBooking(bookingId);
  }

  /**
   * Verify a scanned QR token or manual ticket code and mark it checked-in (Admin only).
   * @param {string} code
   * @param {string} adminUserId
   */
  async verifyTicket(code, adminUserId) {
    if (typeof code !== 'string' || code.trim().length === 0) {
      throw new AppError('Ticket code or QR token is required', 400);
    }

    const ticket = await this.ticketRepository.findByCodeOrToken(code);
    if (!ticket) {
      throw new AppError('Invalid ticket: no matching pass found', 404);
    }

    if (ticket.status === 'cancelled') {
      throw new AppError('This ticket has been cancelled and is invalid for entry', 400);
    }

    if (ticket.status === 'checked_in') {
      throw new AppError('Ticket has already been checked in', 409);
    }

    const checkedIn = await this.ticketRepository.markCheckedInIfValid(ticket._id, adminUserId);
    if (!checkedIn) {
      throw new AppError('Ticket has already been checked in', 409);
    }

    return checkedIn;
  }

  /**
   * Prevent cancellation if any issued ticket has already been checked in.
   * @param {string} bookingId
   */
  async ensureNoCheckedInTickets(bookingId) {
    const hasCheckedIn = await this.ticketRepository.hasCheckedInTickets(bookingId);
    if (hasCheckedIn) {
      throw new AppError(
        'Cannot cancel a booking after one or more tickets have been checked in',
        400
      );
    }
  }

  /**
   * Invalidate all digital tickets when a booking is cancelled.
   * @param {string} bookingId
   */
  async cancelTicketsForBooking(bookingId) {
    await this.ticketRepository.cancelByBooking(bookingId);
  }
}

module.exports = TicketService;
