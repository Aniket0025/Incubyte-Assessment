const AppError = require('../utils/AppError');

const validateCreateReviewBody = (body) => {
  const { rating, title, comment } = body || {};

  if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new AppError('Rating must be a whole number between 1 and 5', 400);
  }

  if (title !== undefined && (typeof title !== 'string' || title.trim().length > 120)) {
    throw new AppError('Review title must be at most 120 characters', 400);
  }

  if (typeof comment !== 'string' || comment.trim().length < 3 || comment.trim().length > 1000) {
    throw new AppError('Comment must be between 3 and 1000 characters', 400);
  }
};

const validateUpdateReviewBody = (body) => {
  if (!body || Object.keys(body).length === 0) {
    throw new AppError('At least one field must be provided for review update', 400);
  }

  const { rating, title, comment } = body;

  if (rating !== undefined && (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5)) {
    throw new AppError('Rating must be a whole number between 1 and 5', 400);
  }

  if (title !== undefined && (typeof title !== 'string' || title.trim().length > 120)) {
    throw new AppError('Review title must be at most 120 characters', 400);
  }

  if (
    comment !== undefined &&
    (typeof comment !== 'string' || comment.trim().length < 3 || comment.trim().length > 1000)
  ) {
    throw new AppError('Comment must be between 3 and 1000 characters', 400);
  }
};

module.exports = { validateCreateReviewBody, validateUpdateReviewBody };
