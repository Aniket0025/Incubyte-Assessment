const AppError = require('../utils/AppError');

/**
 * Business rules for managing and searching events.
 */
class EventService {
  /**
   * @param {import('../repositories/event.repository')} eventRepository
   * @param {import('../repositories/user.repository')} [userRepository]
   * @param {import('../repositories/review.repository')} [reviewRepository]
   * @param {import('../repositories/waitlist.repository')} [waitlistRepository]
   * @param {import('../repositories/notification.repository')} [notificationRepository]
   */
  constructor(
    eventRepository,
    userRepository = null,
    reviewRepository = null,
    waitlistRepository = null,
    notificationRepository = null
  ) {
    this.eventRepository = eventRepository;
    this.userRepository = userRepository;
    this.reviewRepository = reviewRepository;
    this.waitlistRepository = waitlistRepository;
    this.notificationRepository = notificationRepository;
  }

  normalizeCode(code) {
    return code.trim().toUpperCase();
  }

  /**
   * Create a new event while enforcing unique eventCode.
   * @param {object} payload
   * @param {string} adminUserId
   * @returns {Promise<object>}
   */
  async createEvent(payload, adminUserId) {
    const normalizedCode = this.normalizeCode(payload.eventCode);
    const existing = await this.eventRepository.findByEventCode(normalizedCode);

    if (existing) {
      throw new AppError(`An event with code "${normalizedCode}" already exists`, 409);
    }

    return this.eventRepository.create({
      eventCode: normalizedCode,
      name: payload.name.trim(),
      venue: payload.venue.trim(),
      category: payload.category.trim().toLowerCase(),
      dateTime: new Date(payload.dateTime),
      ticketPrice: Number(payload.ticketPrice),
      seatsAvailable: Number(payload.seatsAvailable),
      bannerImage: typeof payload.bannerImage === 'string' ? payload.bannerImage.trim() : '',
      bannerPublicId: typeof payload.bannerPublicId === 'string' ? payload.bannerPublicId.trim() : '',
      createdBy: adminUserId,
    });
  }

  /**
   * Retrieve all upcoming events (or all events when includePast is requested).
   * @param {{ includePast?: boolean }} [options]
   * @returns {Promise<object[]>}
   */
  async getUpcomingEvents(options = {}) {
    if (options.includePast) {
      return this.eventRepository.findAll();
    }
    return this.eventRepository.findUpcoming(new Date());
  }

  /**
   * Search events using normalized query parameters.
   * @param {object} rawQuery
   * @returns {Promise<object[]>}
   */
  async searchEvents(rawQuery = {}) {
    const parseDate = (val) => {
      if (!val) return undefined;
      const date = new Date(val);
      if (Number.isNaN(date.getTime())) {
        throw new AppError(`Invalid date filter: ${val}`, 400);
      }
      return date;
    };

    const parsePrice = (val, label) => {
      if (val === undefined || val === '') return undefined;
      const num = Number(val);
      if (Number.isNaN(num) || num < 0) {
        throw new AppError(`Invalid ${label} filter`, 400);
      }
      return num;
    };

    const filters = {
      q: rawQuery.q ? rawQuery.q.trim() : undefined,
      name: rawQuery.name ? rawQuery.name.trim() : undefined,
      venue: rawQuery.venue ? rawQuery.venue.trim() : undefined,
      category: rawQuery.category ? rawQuery.category.trim().toLowerCase() : undefined,
      startDate: parseDate(rawQuery.startDate),
      endDate: parseDate(rawQuery.endDate),
      minPrice: parsePrice(rawQuery.minPrice, 'minPrice'),
      maxPrice: parsePrice(rawQuery.maxPrice, 'maxPrice'),
    };

    return this.eventRepository.search(filters);
  }

  /**
   * Update an event while ensuring updated eventCode does not collide with another event.
   * @param {string} eventId
   * @param {object} payload
   * @returns {Promise<object>}
   */
  async updateEvent(eventId, payload) {
    const existingEvent = await this.eventRepository.findById(eventId);
    if (!existingEvent) {
      throw new AppError('Event not found', 404);
    }

    const updates = {};

    if (payload.eventCode !== undefined) {
      const normalizedCode = this.normalizeCode(payload.eventCode);
      const codeOwner = await this.eventRepository.findByEventCode(normalizedCode);
      if (codeOwner && codeOwner._id.toString() !== eventId.toString()) {
        throw new AppError(`An event with code "${normalizedCode}" already exists`, 409);
      }
      updates.eventCode = normalizedCode;
    }

    if (payload.name !== undefined) updates.name = payload.name.trim();
    if (payload.venue !== undefined) updates.venue = payload.venue.trim();
    if (payload.category !== undefined) updates.category = payload.category.trim().toLowerCase();
    if (payload.dateTime !== undefined) updates.dateTime = new Date(payload.dateTime);
    if (payload.ticketPrice !== undefined) updates.ticketPrice = Number(payload.ticketPrice);
    if (payload.seatsAvailable !== undefined) updates.seatsAvailable = Number(payload.seatsAvailable);
    if (payload.bannerImage !== undefined) {
      updates.bannerImage = typeof payload.bannerImage === 'string' ? payload.bannerImage.trim() : '';
    }
    if (payload.bannerPublicId !== undefined) {
      updates.bannerPublicId =
        typeof payload.bannerPublicId === 'string' ? payload.bannerPublicId.trim() : '';
    }

    return this.eventRepository.updateById(eventId, updates);
  }

  /**
   * Delete an event by ID.
   * @param {string} eventId
   * @returns {Promise<object>}
   */
  async deleteEvent(eventId) {
    const deleted = await this.eventRepository.deleteById(eventId);
    if (!deleted) {
      throw new AppError('Event not found', 404);
    }
    if (this.userRepository) {
      await this.userRepository.removeEventFromAllSavedLists(eventId);
    }
    if (this.reviewRepository) {
      await this.reviewRepository.deleteByEvent(eventId);
    }
    if (this.waitlistRepository) {
      await this.waitlistRepository.deleteByEvent(eventId);
    }
    if (this.notificationRepository) {
      await this.notificationRepository.deleteByEvent(eventId);
    }
    return deleted;
  }
}

module.exports = EventService;
