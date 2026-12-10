const AppError = require('../utils/AppError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate payload for user registration.
 */
const validateRegisterBody = (body) => {
  const { name, email, password } = body || {};

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    throw new AppError('Name must be at least 2 characters long', 400);
  }

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError('Please provide a valid email address', 400);
  }

  if (!password || typeof password !== 'string' || password.length < 6) {
    throw new AppError('Password must be at least 6 characters long', 400);
  }
};

/**
 * Validate payload for user login.
 */
const validateLoginBody = (body) => {
  const { email, password } = body || {};

  if (!email || typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
    throw new AppError('Please provide a valid email address', 400);
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    throw new AppError('Password is required', 400);
  }
};

module.exports = { validateRegisterBody, validateLoginBody };
