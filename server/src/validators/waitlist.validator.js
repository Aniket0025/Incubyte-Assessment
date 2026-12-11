const AppError = require('../utils/AppError');

const validateJoinWaitlistBody = (body) => {
  const { ticketsRequested } = body || {};
  if (ticketsRequested === undefined) return;
  if (
    typeof ticketsRequested !== 'number' ||
    !Number.isInteger(ticketsRequested) ||
    ticketsRequested < 1
  ) {
    throw new AppError('ticketsRequested must be a whole number of at least 1', 400);
  }
};

module.exports = { validateJoinWaitlistBody };
