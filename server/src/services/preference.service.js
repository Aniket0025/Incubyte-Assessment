const AppError = require('../utils/AppError');

const ALLOWED_LIST_TYPES = ['wishlist', 'favorites'];

/**
 * Business logic for user wishlist and favorite event collections.
 */
class PreferenceService {
  /**
   * @param {import('../repositories/user.repository')} userRepository
   * @param {import('../repositories/event.repository')} eventRepository
   */
  constructor(userRepository, eventRepository) {
    this.userRepository = userRepository;
    this.eventRepository = eventRepository;
  }

  /**
   * Validate saved-list type parameter.
   * @param {string} listType
   */
  assertValidListType(listType) {
    if (!ALLOWED_LIST_TYPES.includes(listType)) {
      throw new AppError(
        `Invalid preference list type "${listType}". Must be "wishlist" or "favorites".`,
        400
      );
    }
  }

  /**
   * Retrieve the user's wishlist and favorites.
   * @param {string} userId
   * @returns {Promise<{ wishlist: object[], favorites: object[] }>}
   */
  async getPreferences(userId) {
    const prefs = await this.userRepository.getSavedEvents(userId);
    if (!prefs) {
      throw new AppError('User not found', 404);
    }
    return prefs;
  }

  /**
   * Add an event to either wishlist or favorites.
   * @param {string} userId
   * @param {'wishlist'|'favorites'} listType
   * @param {string} eventId
   * @returns {Promise<{ wishlist: object[], favorites: object[] }>}
   */
  async addEvent(userId, listType, eventId) {
    this.assertValidListType(listType);

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const updated = await this.userRepository.addToSavedList(userId, listType, eventId);
    if (!updated) {
      throw new AppError('User not found', 404);
    }
    return updated;
  }

  /**
   * Remove an event from either wishlist or favorites.
   * @param {string} userId
   * @param {'wishlist'|'favorites'} listType
   * @param {string} eventId
   * @returns {Promise<{ wishlist: object[], favorites: object[] }>}
   */
  async removeEvent(userId, listType, eventId) {
    this.assertValidListType(listType);

    const updated = await this.userRepository.removeFromSavedList(userId, listType, eventId);
    if (!updated) {
      throw new AppError('User not found', 404);
    }
    return updated;
  }
}

module.exports = PreferenceService;
