const AppError = require('../utils/AppError');
const { assertSingleBookingLimit } = require('../utils/bookingLimit.util');

const SUPPORTED_METHODS = ['card', 'upi', 'netbanking', 'wallet'];

const validateSimulatePaymentBody = (body) => {
  const { eventId, method, tickets, seatNumbers, upiId } = body || {};

  if (!eventId || typeof eventId !== 'string') {
    throw new AppError('eventId is required', 400);
  }

  if (!method || !SUPPORTED_METHODS.includes(method)) {
    throw new AppError('method must be one of card, upi, netbanking, or wallet', 400);
  }

  if (method === 'upi' && upiId !== undefined && (!String(upiId).includes('@'))) {
    throw new AppError('Please provide a valid UPI ID (e.g. name@upi)', 400);
  }

  if (seatNumbers !== undefined) {
    if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      throw new AppError('seatNumbers must be a non-empty array', 400);
    }
    assertSingleBookingLimit(seatNumbers.length);
    return;
  }

  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError('tickets must be a whole number of at least 1', 400);
  }
  assertSingleBookingLimit(tickets);
};

module.exports = { validateSimulatePaymentBody };
