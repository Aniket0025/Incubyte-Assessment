const AppError = require('../utils/AppError');

const validateCreateCouponBody = (body) => {
  const { code, discountType, discountValue } = body || {};
  if (!code || typeof code !== 'string' || !code.trim()) {
    throw new AppError('code is required', 400);
  }
  if (!['percentage', 'fixed'].includes(discountType)) {
    throw new AppError('discountType must be percentage or fixed', 400);
  }
  if (typeof discountValue !== 'number' || Number.isNaN(discountValue) || discountValue <= 0) {
    throw new AppError('discountValue must be a positive number', 400);
  }
};

const validateUpdateCouponBody = (body) => {
  const { code, discountType, discountValue } = body || {};
  if (code !== undefined && (typeof code !== 'string' || !code.trim())) {
    throw new AppError('code cannot be empty', 400);
  }
  if (discountType !== undefined && !['percentage', 'fixed'].includes(discountType)) {
    throw new AppError('discountType must be percentage or fixed', 400);
  }
  if (
    discountValue !== undefined &&
    (typeof discountValue !== 'number' || Number.isNaN(discountValue) || discountValue <= 0)
  ) {
    throw new AppError('discountValue must be a positive number', 400);
  }
};

const validateApplyCouponBody = (body) => {
  const { code, eventId, tickets, seatNumbers } = body || {};
  if (!code || typeof code !== 'string' || !code.trim()) {
    throw new AppError('code is required', 400);
  }
  if (!eventId || typeof eventId !== 'string') {
    throw new AppError('eventId is required', 400);
  }
  if (seatNumbers !== undefined) {
    if (!Array.isArray(seatNumbers) || seatNumbers.length === 0) {
      throw new AppError('seatNumbers must be a non-empty array', 400);
    }
    return;
  }
  if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
    throw new AppError('tickets must be a whole number of at least 1', 400);
  }
};

module.exports = {
  validateCreateCouponBody,
  validateUpdateCouponBody,
  validateApplyCouponBody,
};
