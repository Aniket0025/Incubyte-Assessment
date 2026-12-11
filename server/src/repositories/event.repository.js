const Event = require('../models/Event');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Data access layer for Event persistence and search queries.
 */
class EventRepository {
  /**
   * @param {string} eventCode
   * @returns {Promise<object|null>}
   */
  async findByEventCode(eventCode) {
    return Event.findOne({ eventCode: eventCode.trim().toUpperCase() });
  }

  /**
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async findById(id) {
    return Event.findById(id);
  }

  /**
   * @param {object} eventData
   * @returns {Promise<object>}
   */
  async create(eventData) {
    return Event.create(eventData);
  }

  /**
   * Retrieve all upcoming events sorted chronologically.
   * @param {Date} now
   * @returns {Promise<object[]>}
   */
  async findUpcoming(now = new Date()) {
    return Event.find({ dateTime: { $gt: now } }).sort({ dateTime: 1 });
  }

  /**
   * Retrieve all events (including past), sorted chronologically descending for admin overview.
   * @returns {Promise<object[]>}
   */
  async findAll() {
    return Event.find().sort({ dateTime: -1 });
  }

  /**
   * Search events by name, venue, category, date range, price range, or general keyword.
   * @param {object} filters
   * @returns {Promise<object[]>}
   */
  async search(filters = {}) {
    const query = {};

    if (filters.q) {
      const pattern = new RegExp(escapeRegex(filters.q), 'i');
      query.$or = [{ name: pattern }, { venue: pattern }, { eventCode: pattern }];
    }

    if (filters.name) {
      query.name = new RegExp(escapeRegex(filters.name), 'i');
    }

    if (filters.venue) {
      query.venue = new RegExp(escapeRegex(filters.venue), 'i');
    }

    if (filters.category) {
      query.category = filters.category.toLowerCase();
    }

    if (filters.startDate || filters.endDate) {
      query.dateTime = {};
      if (filters.startDate) {
        query.dateTime.$gte = filters.startDate;
      }
      if (filters.endDate) {
        query.dateTime.$lte = filters.endDate;
      }
    } else {
      query.dateTime = { $gt: new Date() };
    }

    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      query.ticketPrice = {};
      if (filters.minPrice !== undefined) {
        query.ticketPrice.$gte = filters.minPrice;
      }
      if (filters.maxPrice !== undefined) {
        query.ticketPrice.$lte = filters.maxPrice;
      }
    }

    return Event.find(query).sort({ dateTime: 1 });
  }

  /**
   * @param {string} id
   * @param {object} updates
   * @returns {Promise<object|null>}
   */
  async updateById(id, updates) {
    return Event.findByIdAndUpdate(id, updates, { returnDocument: 'after', runValidators: true });
  }

  /**
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async deleteById(id) {
    return Event.findByIdAndDelete(id);
  }

  /**
   * Atomically decrement seatsAvailable only if enough seats remain and event has not started.
   * @param {string} id
   * @param {number} tickets
   * @param {Date} now
   * @returns {Promise<object|null>}
   */
  async decrementSeatsIfAvailable(id, tickets, now = new Date()) {
    return Event.findOneAndUpdate(
      {
        _id: id,
        dateTime: { $gt: now },
        seatsAvailable: { $gte: tickets },
      },
      { $inc: { seatsAvailable: -tickets } },
      { returnDocument: 'after' }
    );
  }

  /**
   * Atomically increment seatsAvailable for an event.
   * @param {string} id
   * @param {number} seats
   * @returns {Promise<object|null>}
   */
  async incrementSeats(id, seats) {
    return Event.findByIdAndUpdate(
      id,
      { $inc: { seatsAvailable: seats } },
      { returnDocument: 'after' }
    );
  }

  /**
   * Persist recalculated average rating and review count on an event.
   * @param {string} id
   * @param {{ averageRating: number, reviewCount: number }} stats
   * @returns {Promise<object|null>}
   */
  async updateRatingStats(id, { averageRating, reviewCount }) {
    return Event.findByIdAndUpdate(
      id,
      { averageRating, reviewCount },
      { returnDocument: 'after' }
    );
  }
}

module.exports = EventRepository;
