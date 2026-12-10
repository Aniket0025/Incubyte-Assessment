const AppError = require('../utils/AppError');

/**
 * Validate ticket booking request payload.
 */
const validateBookTicketsBody = (body) => {
  const { tickets } = body || {};
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError('tickets must be a whole number of at least 1', 400);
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
