const AppError = require('../utils/AppError');

const validateVerifyTicketBody = (body) => {
  const { code } = body || {};
  if (typeof code !== 'string' || code.trim().length === 0) {
    throw new AppError('code is required to verify a ticket', 400);
  }
};

module.exports = { validateVerifyTicketBody };
