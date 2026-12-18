const AppError = require('../utils/AppError');
const { MAX_TICKETS_PER_BOOKING, assertSingleBookingLimit } = require('../utils/bookingLimit.util');

/**
 * Validate ticket booking request payload (supports quantity-only or explicit seatNumbers).
 */
const validateBookTicketsBody = (body) => {
  const { tickets, seatNumbers } = body || {};

  if (seatNumbers !== undefined) {
    if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      throw new AppError('seatNumbers must be a non-empty array of seat labels', 400);
    }
    const invalidSeat = seatNumbers.some(
      (seat) => typeof seat !== 'string' || seat.trim().length === 0
    );
    if (invalidSeat) {
      throw new AppError('Every seatNumber must be a non-empty string', 400);
    }
    assertSingleBookingLimit(seatNumbers.length);
    if (tickets !== undefined) {
      if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets !== seatNumbers.length) {
        throw new AppError('tickets count must match the number of selected seatNumbers', 400);
      }
    }
    return;
  }

  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError('tickets must be a whole number of at least 1', 400);
  }
  if (tickets > MAX_TICKETS_PER_BOOKING) {
    throw new AppError(`Maximum ${MAX_TICKETS_PER_BOOKING} tickets allowed per booking`, 400);
  }
};

/**
 * Validate admin add-seats request payload.
 */
const validateAddSeatsBody = (body) => {
  const { seats } = body || {};
  if (typeof seats !== 'number' || !Number.isInteger(seats) || seats < 1) {
    throw new AppError('seats must be a whole number of at least 1', 400);
  }
};

module.exports = { validateBookTicketsBody, validateAddSeatsBody };
