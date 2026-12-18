const AppError = require('./AppError');

const MAX_TICKETS_PER_BOOKING = 5;

/**
 * Ensure requested ticket count does not exceed the single-booking maximum.
 * @param {number} ticketCount
 */
const assertSingleBookingLimit = (ticketCount) => {
  if (ticketCount > MAX_TICKETS_PER_BOOKING) {
    throw new AppError(
      `Maximum ${MAX_TICKETS_PER_BOOKING} tickets allowed per booking`,
      400
    );
  }
};

/**
 * Ensure cumulative confirmed tickets held by a user for an event do not exceed the maximum.
 * @param {import('../repositories/booking.repository')|null} bookingRepository
 * @param {string} userId
 * @param {string} eventId
 * @param {number} requestedTickets
 */
const assertUserEventTicketLimit = async (
  bookingRepository,
  userId,
  eventId,
  requestedTickets
) => {
  if (typeof bookingRepository?.countConfirmedTicketsByUserAndEvent !== 'function') {
    return;
  }

  const existingTickets = await bookingRepository.countConfirmedTicketsByUserAndEvent(
    userId,
    eventId
  );
  if (existingTickets + requestedTickets > MAX_TICKETS_PER_BOOKING) {
    const remaining = Math.max(0, MAX_TICKETS_PER_BOOKING - existingTickets);
    throw new AppError(
      `Ticket limit exceeded: you already hold ${existingTickets} ticket(s) for this show (you can book ${remaining} more, max ${MAX_TICKETS_PER_BOOKING})`,
      400
    );
  }
};

module.exports = {
  MAX_TICKETS_PER_BOOKING,
  assertSingleBookingLimit,
  assertUserEventTicketLimit,
};
