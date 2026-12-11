const AppError = require('../utils/AppError');

const isNonEmptyString = (val) => typeof val === 'string' && val.trim().length > 0;

/**
 * Validate payload for creating a new event.
 */
const validateCreateEventBody = (body) => {
  const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = body || {};

  if (!isNonEmptyString(eventCode)) {
    throw new AppError('Event code is required', 400);
  }
  if (!isNonEmptyString(name)) {
    throw new AppError('Event name is required', 400);
  }
  if (!isNonEmptyString(venue)) {
    throw new AppError('Venue is required', 400);
  }
  if (!isNonEmptyString(category)) {
    throw new AppError('Category is required', 400);
  }

  const parsedDate = new Date(dateTime);
  if (!dateTime || Number.isNaN(parsedDate.getTime())) {
    throw new AppError('A valid dateTime is required', 400);
  }

  if (typeof ticketPrice !== 'number' || Number.isNaN(ticketPrice) || ticketPrice < 0) {
    throw new AppError('Ticket price must be a non-negative number', 400);
  }

  if (!Number.isInteger(seatsAvailable) || seatsAvailable < 0) {
    throw new AppError('Seats available must be a non-negative whole number', 400);
  }

  if (body.bannerImage !== undefined && body.bannerImage !== '') {
    if (typeof body.bannerImage !== 'string' || !/^https?:\/\/.+/i.test(body.bannerImage.trim())) {
      throw new AppError('bannerImage must be a valid HTTP/HTTPS image URL', 400);
    }
  }
};

/**
 * Validate partial payload for updating an existing event.
 */
const validateUpdateEventBody = (body) => {
  if (!body || Object.keys(body).length === 0) {
    throw new AppError('At least one field must be provided for update', 400);
  }

  const { eventCode, name, venue, category, dateTime, ticketPrice, seatsAvailable } = body;

  if (eventCode !== undefined && !isNonEmptyString(eventCode)) {
    throw new AppError('Event code cannot be empty', 400);
  }
  if (name !== undefined && !isNonEmptyString(name)) {
    throw new AppError('Event name cannot be empty', 400);
  }
  if (venue !== undefined && !isNonEmptyString(venue)) {
    throw new AppError('Venue cannot be empty', 400);
  }
  if (category !== undefined && !isNonEmptyString(category)) {
    throw new AppError('Category cannot be empty', 400);
  }
  if (dateTime !== undefined && Number.isNaN(new Date(dateTime).getTime())) {
    throw new AppError('Invalid dateTime value', 400);
  }
  if (ticketPrice !== undefined && (typeof ticketPrice !== 'number' || Number.isNaN(ticketPrice) || ticketPrice < 0)) {
    throw new AppError('Ticket price must be a non-negative number', 400);
  }
  if (seatsAvailable !== undefined && (!Number.isInteger(seatsAvailable) || seatsAvailable < 0)) {
    throw new AppError('Seats available must be a non-negative whole number', 400);
  }
  if (body.bannerImage !== undefined && body.bannerImage !== '') {
    if (typeof body.bannerImage !== 'string' || !/^https?:\/\/.+/i.test(body.bannerImage.trim())) {
      throw new AppError('bannerImage must be a valid HTTP/HTTPS image URL', 400);
    }
  }
};

module.exports = { validateCreateEventBody, validateUpdateEventBody };
