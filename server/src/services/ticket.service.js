const crypto = require('crypto');
const QRCode = require('qrcode');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { generateSeatMap, resolveEventBookedSeats } = require('../utils/seatMap.util');

/**
 * Business logic for issuing tamper-evident QR digital tickets and gate verification.
 */
class TicketService {
  /**
   * @param {import('../repositories/ticket.repository')} ticketRepository
   * @param {import('../repositories/booking.repository')} bookingRepository
   * @param {import('../repositories/event.repository')} [eventRepository]
   */
  constructor(ticketRepository, bookingRepository, eventRepository = null) {
    this.ticketRepository = ticketRepository;
    this.bookingRepository = bookingRepository;
    this.eventRepository = eventRepository;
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
   * Check whether a dot-delimited QR token payload has a valid HMAC-SHA256 signature.
   * Returns null if input is a short manual pass code (not a full QR payload).
   * @param {string} rawCode
   * @returns {boolean|null}
   */
  verifyQrTokenSignature(rawCode) {
    const parts = rawCode.trim().split('.');
    if (parts.length !== 5) return null;
    const [ticketCode, bookingId, eventId, nonce, providedSig] = parts;
    const payload = `${ticketCode}.${bookingId}.${eventId}.${nonce}`;
    const expectedSig = crypto
      .createHmac('sha256', env.jwtSecret)
      .update(payload)
      .digest('hex')
      .slice(0, 24);

    if (providedSig.length !== expectedSig.length) return false;
    return crypto.timingSafeEqual(Buffer.from(providedSig), Buffer.from(expectedSig));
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
   * Classifies fake/tampered signatures, cancelled passes, and duplicate check-ins.
   * @param {string} code
   * @param {string} adminUserId
   */
  async verifyTicket(code, adminUserId) {
    if (typeof code !== 'string' || code.trim().length === 0) {
      throw new AppError('Ticket code or QR token is required', 400);
    }

    const trimmed = code.trim();
    const sigCheck = this.verifyQrTokenSignature(trimmed);
    if (sigCheck === false) {
      throw new AppError(
        'FAKE / TAMPERED QR: cryptographic signature verification failed',
        404,
        { verdict: 'FAKE', reason: 'tampered_signature', scannedCode: trimmed }
      );
    }

    const ticket = await this.ticketRepository.findByCodeOrToken(trimmed);
    if (!ticket) {
      throw new AppError(
        'FAKE / UNKNOWN PASS: no matching ticket exists in Box Office registry',
        404,
        { verdict: 'FAKE', reason: 'not_found', scannedCode: trimmed }
      );
    }

    const diagnosticTicket = {
      ticketCode: ticket.ticketCode,
      seatNumber: ticket.seatNumber,
      eventId: ticket.event?._id?.toString?.() || ticket.event?.toString?.() || null,
      eventCode: ticket.event?.eventCode || null,
      eventName: ticket.event?.name || null,
      holderName: ticket.user?.name || null,
      holderEmail: ticket.user?.email || null,
      checkedInAt: ticket.checkedInAt || null,
      checkedInByName: ticket.checkedInBy?.name || null,
    };

    if (ticket.status === 'cancelled') {
      throw new AppError(
        'CANCELLED PASS: this booking was cancelled and the ticket is void',
        400,
        { verdict: 'CANCELLED', reason: 'cancelled_booking', ticket: diagnosticTicket }
      );
    }

    if (ticket.status === 'checked_in') {
      throw new AppError(
        `DUPLICATE ENTRY: Seat ${ticket.seatNumber} (${ticket.ticketCode}) was already checked in`,
        409,
        { verdict: 'DUPLICATE', reason: 'already_checked_in', ticket: diagnosticTicket }
      );
    }

    const checkedIn = await this.ticketRepository.markCheckedInIfValid(ticket._id, adminUserId);
    if (!checkedIn) {
      throw new AppError(
        `DUPLICATE ENTRY: Seat ${ticket.seatNumber} (${ticket.ticketCode}) was already checked in`,
        409,
        { verdict: 'DUPLICATE', reason: 'already_checked_in', ticket: diagnosticTicket }
      );
    }

    return checkedIn;
  }

  /**
   * Build the live Gate Verification Seat Map for an event showing verified, pending,
   * available (unsold), and cancelled passes (Admin only).
   * @param {string} eventId
   */
  async getEventGateSeatMap(eventId) {
    if (!this.eventRepository) {
      throw new AppError('Event repository is not configured for gate map inspection', 500);
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const [bookedSeats, tickets] = await Promise.all([
      resolveEventBookedSeats(event, this.bookingRepository),
      this.ticketRepository.findByEvent(eventId),
    ]);

    const bookedSet = new Set(bookedSeats);
    const totalSeats = event.seatsAvailable + bookedSet.size;
    const baseSeats = generateSeatMap(totalSeats, bookedSeats);

    // Track active (valid or checked_in) tickets by seatNumber, and cancelled passes separately
    const activeTicketBySeat = new Map();
    const cancelledTickets = [];

    for (const t of tickets) {
      const summary = {
        ticketId: t._id.toString(),
        ticketCode: t.ticketCode,
        seatNumber: t.seatNumber,
        status: t.status,
        holderName: t.user?.name || 'Patron',
        holderEmail: t.user?.email || '',
        checkedInAt: t.checkedInAt || null,
        checkedInByName: t.checkedInBy?.name || null,
      };
      if (t.status === 'cancelled') {
        cancelledTickets.push(summary);
      } else {
        activeTicketBySeat.set(String(t.seatNumber || '').toUpperCase(), summary);
      }
    }

    let verifiedCount = 0;
    let pendingCount = 0;
    let availableCount = 0;

    const seats = baseSeats.map((seat) => {
      const ticket = activeTicketBySeat.get(seat.seatNumber) || null;
      let gateStatus = 'available';

      if (ticket?.status === 'checked_in') {
        gateStatus = 'verified';
        verifiedCount += 1;
      } else if (ticket?.status === 'valid') {
        gateStatus = 'pending';
        pendingCount += 1;
      } else if (seat.status === 'booked') {
        gateStatus = 'booked_unissued';
        pendingCount += 1;
      } else {
        availableCount += 1;
      }

      return {
        ...seat,
        gateStatus,
        ticket,
      };
    });

    return {
      eventId: event._id.toString(),
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      dateTime: event.dateTime,
      totalSeats,
      bookedSeatsCount: bookedSet.size,
      verifiedCount,
      pendingCount,
      availableCount,
      cancelledCount: cancelledTickets.length,
      seats,
      cancelledTickets,
    };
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
