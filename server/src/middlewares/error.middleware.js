const AppError = require('../utils/AppError');
const env = require('../config/env');

/**
 * Normalize known Mongoose and JWT errors into operational AppErrors.
 * @param {Error} err
 * @returns {AppError}
 */
const normalizeError = (err) => {
  if (err instanceof AppError) {
    return err;
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    return new AppError(`Duplicate value for ${duplicateField}`, 409);
  }

  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    return new AppError(messages.join(', ') || 'Validation failed', 400);
  }

  if (err.name === 'CastError') {
    return new AppError(`Invalid ${err.path || 'identifier'}: ${err.value}`, 400);
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return new AppError('Invalid or expired authentication token', 401);
  }

  return new AppError(err.message || 'Internal server error', err.statusCode || 500);
};

/**
 * Global Express error handling middleware.
 */
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const normalized = normalizeError(err);

  const responseBody = {
    success: false,
    message: normalized.message,
    ...(normalized.details ? { details: normalized.details } : {}),
  };

  if (env.nodeEnv === 'development' && normalized.statusCode === 500) {
    responseBody.stack = err.stack;
  }

  res.status(normalized.statusCode).json(responseBody);
};

module.exports = errorHandler;
