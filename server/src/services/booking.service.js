const AppError = require('../utils/AppError');
const { generateSeatMap, getValidSeatSet } = require('../utils/seatMap.util');

/**
 * Business logic for ticket bookings, seat selection, seat replenishment, and cancellations.
 */
class BookingService {
  /**
   * @param {import('../repositories/booking.repository')} bookingRepository
   * @param {import('../repositories/event.repository')} eventRepository
   * @param {import('./waitlist.service')} [waitlistService]
   * @param {import('./ticket.service')} [ticketService]
   * @param {import('./payment.service')} [paymentService]
   */
  constructor(
    bookingRepository,
    eventRepository,
    waitlistService = null,
    ticketService = null,
    paymentService = null
  ) {
    this.bookingRepository = bookingRepository;
    this.eventRepository = eventRepository;
    this.waitlistService = waitlistService;
    this.ticketService = ticketService;
    this.paymentService = paymentService;
  }

  /**
   * Ensure a numeric count is a whole integer >= 1.
   * @param {unknown} value
   * @param {string} fieldName
   */
  assertPositiveInteger(value, fieldName) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new AppError(`${fieldName} must be a whole number of at least 1`, 400);
    }
  }

  /**
   * Normalize and validate selected seat numbers (uniqueness and non-empty strings).
   * @param {string[]} seatNumbers
   * @returns {string[]}
   */
  normalizeSeatNumbers(seatNumbers) {
    if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      throw new AppError('seatNumbers must be a non-empty array', 400);
    }
    const normalized = seatNumbers.map((seat) => {
      if (typeof seat !== 'string' || !seat.trim()) {
        throw new AppError('Invalid seat label', 400);
      }
      return seat.trim().toUpperCase();
    });

    if (new Set(normalized).size !== normalized.length) {
      throw new AppError('Duplicate seat numbers cannot be selected', 400);
    }
    return normalized;
  }

  /**
   * Retrieve the live seat map for an event.
   * @param {string} eventId
   */
  async getEventSeatMap(eventId) {
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const bookedSeats = (event.bookedSeats || []).map((s) => s.toUpperCase());
    const totalSeats = event.seatsAvailable + bookedSeats.length;
    const seats = generateSeatMap(totalSeats, bookedSeats);

    return {
      eventId: event._id.toString(),
      eventCode: event.eventCode,
      name: event.name,
      totalSeats,
      seatsAvailable: event.seatsAvailable,
      bookedSeats,
      seats,
    };
  }

  /**
   * Book tickets for an upcoming event (supports quantity-based or explicit seatNumbers selection).
   * @param {string} userId
   * @param {string} eventId
   * @param {number} [tickets]
   * @param {string[]} [seatNumbers]
   * @returns {Promise<object>}
   */
  async bookTickets(userId, eventId, tickets, seatNumbers, paymentId) {
    let normalizedSeats = null;
    let ticketCount = tickets;

    if (seatNumbers !== undefined) {
      normalizedSeats = this.normalizeSeatNumbers(seatNumbers);
      if (tickets !== undefined && tickets !== normalizedSeats.length) {
        throw new AppError('tickets count must match selected seatNumbers', 400);
      }
      ticketCount = normalizedSeats.length;
    } else {
      this.assertPositiveInteger(ticketCount, 'tickets');
    }

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const now = new Date();
    if (new Date(event.dateTime) <= now) {
      throw new AppError('Cannot book tickets for an event that has already started', 400);
    }

    const expectedTotalPrice = Number((event.ticketPrice * ticketCount).toFixed(2));
    let verifiedPayment = null;
    if (paymentId && this.paymentService) {
      verifiedPayment = await this.paymentService.verifyPaymentForBooking(paymentId, {
        userId,
        eventId,
        expectedAmount: expectedTotalPrice,
      });
    }

    if (normalizedSeats) {
      const totalCapacity = event.seatsAvailable + (event.bookedSeats?.length || 0);
      const validSet = getValidSeatSet(totalCapacity);
      const invalidSeat = normalizedSeats.find((seat) => !validSet.has(seat));
      if (invalidSeat) {
        throw new AppError(`Seat "${invalidSeat}" does not exist for this event`, 400);
      }
    }

    const updatedEvent = normalizedSeats
      ? await this.eventRepository.reserveSpecificSeats(eventId, normalizedSeats, now)
      : await this.eventRepository.decrementSeatsIfAvailable(eventId, ticketCount, now);

    if (!updatedEvent) {
      throw new AppError(
        normalizedSeats
          ? 'One or more selected seats are already booked or unavailable'
          : 'Not enough seats available for this booking',
        409
      );
    }

    const reservedSeats = normalizedSeats || updatedEvent._assignedSeatNumbers || [];

    try {
      const totalPrice = expectedTotalPrice;
      const bookingPayload = {
        user: userId,
        event: eventId,
        tickets: ticketCount,
        totalPrice,
        bookedAt: new Date(),
        status: 'confirmed',
      };

      if (reservedSeats.length > 0) {
        bookingPayload.seatNumbers = reservedSeats;
      }

      if (verifiedPayment) {
        bookingPayload.payment = {
          paymentId: verifiedPayment._id,
          transactionId: verifiedPayment.transactionId,
          method: verifiedPayment.method,
          maskedDetails: verifiedPayment.maskedDetails,
          paymentStatus: 'paid',
          paidAt: verifiedPayment.createdAt || new Date(),
        };
      }

      const booking = await this.bookingRepository.create(bookingPayload);
      if (verifiedPayment && this.paymentService) {
        await this.paymentService.linkBooking(verifiedPayment._id, booking._id);
      }
      if (this.ticketService) {
        await this.ticketService.issueTicketsForBooking(booking, event, userId);
      }
      if (this.waitlistService) {
        await this.waitlistService.markFulfilledIfWaitlisted(userId, eventId);
      }
      return booking;
    } catch (error) {
      // Roll back seat decrement and seat labels if creating the booking document fails.
      if (reservedSeats.length > 0) {
        await this.eventRepository.incrementSeats(eventId, ticketCount, reservedSeats);
      } else {
        await this.eventRepository.incrementSeats(eventId, ticketCount);
      }
      throw error;
    }
  }

  /**
   * Add additional seats to an event (Admin operation).
   * @param {string} eventId
   * @param {number} seats
   * @returns {Promise<object>}
   */
  async addSeats(eventId, seats) {
    this.assertPositiveInteger(seats, 'seats');

    const updatedEvent = await this.eventRepository.incrementSeats(eventId, seats);
    if (!updatedEvent) {
      throw new AppError('Event not found', 404);
    }

    if (this.waitlistService) {
      await this.waitlistService.notifyAvailableSeats(updatedEvent);
    }

    return updatedEvent;
  }

  /**
   * Get all bookings created by the authenticated user.
   * @param {string} userId
   * @returns {Promise<object[]>}
   */
  async getMyBookings(userId) {
    return this.bookingRepository.findByUser(userId);
  }

  /**
   * Cancel a user's own confirmed booking before the event starts and restore seats.
   * @param {string} bookingId
   * @param {string} userId
   * @returns {Promise<object>}
   */
  async cancelBooking(bookingId, userId) {
    const booking = await this.bookingRepository.findById(bookingId);
    if (!booking) {
      throw new AppError('Booking not found', 404);
    }

    const ownerId = booking.user._id ? booking.user._id.toString() : booking.user.toString();
    if (ownerId !== userId.toString()) {
      throw new AppError('Forbidden: you can only cancel your own bookings', 403);
    }

    if (booking.status === 'cancelled') {
      throw new AppError('Booking has already been cancelled', 409);
    }

    if (!booking.event) {
      throw new AppError('Associated event no longer exists', 404);
    }

    if (new Date(booking.event.dateTime) <= new Date()) {
      throw new AppError('Cannot cancel a booking after the event has started', 400);
    }

    if (this.ticketService) {
      await this.ticketService.ensureNoCheckedInTickets(bookingId);
    }

    const cancelledBooking = await this.bookingRepository.markCancelledIfConfirmed(bookingId);
    if (!cancelledBooking) {
      throw new AppError('Booking has already been cancelled', 409);
    }

    if (this.ticketService) {
      await this.ticketService.cancelTicketsForBooking(bookingId);
    }

    const eventId = booking.event._id ? booking.event._id.toString() : booking.event.toString();
    const hasSeatNumbers = Array.isArray(booking.seatNumbers) && booking.seatNumbers.length > 0;
    const updatedEvent = hasSeatNumbers
      ? await this.eventRepository.incrementSeats(eventId, booking.tickets, booking.seatNumbers)
      : await this.eventRepository.incrementSeats(eventId, booking.tickets);

    let updatedCancelledBooking = cancelledBooking;
    if (this.paymentService && cancelledBooking.payment?.paymentId) {
      await this.paymentService.refundPayment(cancelledBooking.payment.paymentId);
      if (typeof this.bookingRepository.markPaymentRefunded === 'function') {
        updatedCancelledBooking = await this.bookingRepository.markPaymentRefunded(bookingId);
      }
    }

    if (this.waitlistService && updatedEvent) {
      await this.waitlistService.notifyAvailableSeats(updatedEvent);
    }

    return updatedCancelledBooking;
  }
}

module.exports = BookingService;
