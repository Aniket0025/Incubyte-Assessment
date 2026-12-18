const AppError = require('../utils/AppError');
const {
  assertSingleBookingLimit,
  assertUserEventTicketLimit,
} = require('../utils/bookingLimit.util');
const {
  generateSeatMap,
  normalizeSeatNumbers,
  assertSeatsWithinCapacity,
  resolveEventBookedSeats,
} = require('../utils/seatMap.util');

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
   * @param {import('./coupon.service')} [couponService]
   */
  constructor(
    bookingRepository,
    eventRepository,
    waitlistService = null,
    ticketService = null,
    paymentService = null,
    couponService = null
  ) {
    this.bookingRepository = bookingRepository;
    this.eventRepository = eventRepository;
    this.waitlistService = waitlistService;
    this.ticketService = ticketService;
    this.paymentService = paymentService;
    this.couponService = couponService;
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
    return normalizeSeatNumbers(seatNumbers);
  }

  /**
   * Merge booked seats tracked on the event document with any confirmed bookings' seats.
   * @param {object} event
   * @returns {Promise<string[]>}
   */
  async resolveBookedSeats(event) {
    return resolveEventBookedSeats(event, this.bookingRepository);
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

    const bookedSeats = await this.resolveBookedSeats(event);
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
   * @param {string} [paymentId]
   * @param {string} [couponCode]
   * @returns {Promise<object>}
   */
  async bookTickets(userId, eventId, tickets, seatNumbers, paymentId, couponCode) {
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
    assertSingleBookingLimit(ticketCount);

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const now = new Date();
    if (new Date(event.dateTime) <= now) {
      throw new AppError('Cannot book tickets for an event that has already started', 400);
    }

    await assertUserEventTicketLimit(this.bookingRepository, userId, eventId, ticketCount);

    const subtotalPrice = Number((event.ticketPrice * ticketCount).toFixed(2));
    let discountAmount = 0;
    let appliedCouponCode = null;
    let discountMeta = null;
    let expectedTotalPrice = subtotalPrice;

    if (couponCode && this.couponService) {
      discountMeta = await this.couponService.validateAndCalculateDiscount({
        code: couponCode,
        userId,
        event,
        subtotal: subtotalPrice,
        ticketCount,
      });
      discountAmount = discountMeta.discountAmount;
      appliedCouponCode = discountMeta.couponCode;
      expectedTotalPrice = discountMeta.finalTotal;
    }

    let verifiedPayment = null;
    if (paymentId && this.paymentService) {
      verifiedPayment = await this.paymentService.verifyPaymentForBooking(paymentId, {
        userId,
        eventId,
        expectedAmount: expectedTotalPrice,
      });
    }

    if (normalizedSeats) {
      const bookedSeats = await this.resolveBookedSeats(event);
      const totalCapacity = event.seatsAvailable + bookedSeats.length;
      assertSeatsWithinCapacity(normalizedSeats, totalCapacity);

      const bookedSet = new Set(bookedSeats);
      const alreadyBooked = normalizedSeats.filter((seat) => bookedSet.has(seat));
      if (alreadyBooked.length > 0) {
        throw new AppError(
          `Seat(s) ${alreadyBooked.join(', ')} are already booked`,
          409
        );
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

    let couponRedeemed = false;
    try {
      if (discountMeta && this.couponService) {
        await this.couponService.redeemCoupon(discountMeta.coupon._id);
        couponRedeemed = true;
      }

      const totalPrice = expectedTotalPrice;
      const bookingPayload = {
        user: userId,
        event: eventId,
        tickets: ticketCount,
        subtotalPrice,
        discountAmount,
        ...(appliedCouponCode ? { couponCode: appliedCouponCode } : {}),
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
      if (couponRedeemed && appliedCouponCode && typeof this.couponService?.releaseCouponUsage === 'function') {
        await this.couponService.releaseCouponUsage(appliedCouponCode);
      }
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

    if (
      cancelledBooking.couponCode &&
      typeof this.couponService?.releaseCouponUsage === 'function'
    ) {
      await this.couponService.releaseCouponUsage(cancelledBooking.couponCode);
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
