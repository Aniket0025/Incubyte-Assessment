const AppError = require('../utils/AppError');

/**
 * Business logic for ticket bookings, seat replenishment, and cancellations.
 */
class BookingService {
  /**
   * @param {import('../repositories/booking.repository')} bookingRepository
   * @param {import('../repositories/event.repository')} eventRepository
   * @param {import('./waitlist.service')} [waitlistService]
   */
  constructor(bookingRepository, eventRepository, waitlistService = null) {
    this.bookingRepository = bookingRepository;
    this.eventRepository = eventRepository;
    this.waitlistService = waitlistService;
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
   * Book tickets for an upcoming event and store a price-locked booking record.
   * @param {string} userId
   * @param {string} eventId
   * @param {number} tickets
   * @returns {Promise<object>}
   */
  async bookTickets(userId, eventId, tickets) {
    this.assertPositiveInteger(tickets, 'tickets');

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const now = new Date();
    if (new Date(event.dateTime) <= now) {
      throw new AppError('Cannot book tickets for an event that has already started', 400);
    }

    const updatedEvent = await this.eventRepository.decrementSeatsIfAvailable(
      eventId,
      tickets,
      now
    );
    if (!updatedEvent) {
      throw new AppError('Not enough seats available for this booking', 409);
    }

    try {
      const totalPrice = Number((event.ticketPrice * tickets).toFixed(2));
      const booking = await this.bookingRepository.create({
        user: userId,
        event: eventId,
        tickets,
        totalPrice,
        bookedAt: new Date(),
        status: 'confirmed',
      });
      if (this.waitlistService) {
        await this.waitlistService.markFulfilledIfWaitlisted(userId, eventId);
      }
      return booking;
    } catch (error) {
      // Roll back seat decrement if creating the booking document fails.
      await this.eventRepository.incrementSeats(eventId, tickets);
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

    const cancelledBooking = await this.bookingRepository.markCancelledIfConfirmed(bookingId);
    if (!cancelledBooking) {
      throw new AppError('Booking has already been cancelled', 409);
    }

    const eventId = booking.event._id ? booking.event._id.toString() : booking.event.toString();
    const updatedEvent = await this.eventRepository.incrementSeats(eventId, booking.tickets);

    if (this.waitlistService && updatedEvent) {
      await this.waitlistService.notifyAvailableSeats(updatedEvent);
    }

    return cancelledBooking;
  }
}

module.exports = BookingService;
