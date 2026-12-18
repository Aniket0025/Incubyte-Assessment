const Booking = require('../models/Booking');

/**
 * Data access layer for Booking persistence.
 */
class BookingRepository {
  /**
   * @param {object} bookingData
   * @returns {Promise<object>}
   */
  async create(bookingData) {
    return Booking.create(bookingData);
  }

  /**
   * Retrieve all bookings belonging to a user with populated event summary.
   * @param {string} userId
   * @returns {Promise<object[]>}
   */
  async findByUser(userId) {
    return Booking.find({ user: userId })
      .populate('event', 'eventCode name venue category dateTime ticketPrice seatsAvailable bannerImage')
      .sort({ bookedAt: -1 });
  }

  /**
   * Find a single booking by ID with populated event details.
   * @param {string} bookingId
   * @returns {Promise<object|null>}
   */
  async findById(bookingId) {
    return Booking.findById(bookingId).populate(
      'event',
      'eventCode name venue category dateTime ticketPrice seatsAvailable bannerImage'
    );
  }

  /**
   * Atomically transition a confirmed booking to cancelled to prevent double cancellation.
   * @param {string} bookingId
   * @returns {Promise<object|null>}
   */
  async markCancelledIfConfirmed(bookingId) {
    return Booking.findOneAndUpdate(
      { _id: bookingId, status: 'confirmed' },
      { status: 'cancelled', cancelledAt: new Date() },
      { returnDocument: 'after' }
    ).populate('event', 'eventCode name venue category dateTime ticketPrice seatsAvailable');
  }

  /**
   * Mark a booking's linked payment snapshot as refunded.
   * @param {string} bookingId
   * @returns {Promise<object|null>}
   */
  async markPaymentRefunded(bookingId) {
    return Booking.findByIdAndUpdate(
      bookingId,
      {
        'payment.paymentStatus': 'refunded',
        'payment.refundedAt': new Date(),
      },
      { returnDocument: 'after' }
    ).populate('event', 'eventCode name venue category dateTime ticketPrice seatsAvailable');
  }

  /**
   * Count total confirmed tickets already held by a user for a specific event.
   * @param {string} userId
   * @param {string} eventId
   * @returns {Promise<number>}
   */
  async countConfirmedTicketsByUserAndEvent(userId, eventId) {
    const bookings = await Booking.find(
      { user: userId, event: eventId, status: 'confirmed' },
      { tickets: 1, _id: 0 }
    ).lean();
    return bookings.reduce((sum, booking) => sum + (booking.tickets || 0), 0);
  }

  /**
   * Collect all unique seat numbers currently reserved by confirmed bookings for an event.
   * @param {string} eventId
   * @returns {Promise<string[]>}
   */
  async findConfirmedSeatsByEvent(eventId) {
    const bookings = await Booking.find(
      { event: eventId, status: 'confirmed', seatNumbers: { $exists: true, $ne: [] } },
      { seatNumbers: 1, _id: 0 }
    ).lean();

    const seats = new Set();
    for (const booking of bookings) {
      for (const seat of booking.seatNumbers || []) {
        if (typeof seat === 'string' && seat.trim()) {
          seats.add(seat.trim().toUpperCase());
        }
      }
    }
    return Array.from(seats);
  }
}

module.exports = BookingRepository;
