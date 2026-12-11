const User = require('../models/User');

const SAVED_EVENT_SELECT =
  'eventCode name venue category dateTime ticketPrice seatsAvailable bannerImage averageRating reviewCount';

/**
 * Data access layer for User persistence and saved event lists (wishlist & favorites).
 */
class UserRepository {
  /**
   * Find a user by normalized email.
   * @param {string} email
   * @returns {Promise<object|null>}
   */
  async findByEmail(email) {
    return User.findOne({ email: email.toLowerCase().trim() });
  }

  /**
   * Find a user by ID without exposing the password hash.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async findById(id) {
    return User.findById(id).select('-password');
  }

  /**
   * Persist a new user document.
   * @param {{ name: string, email: string, password: string, role?: string }} userData
   * @returns {Promise<object>}
   */
  async create(userData) {
    return User.create(userData);
  }

  /**
   * Retrieve a user's populated wishlist and favorites lists.
   * @param {string} userId
   * @returns {Promise<{ wishlist: object[], favorites: object[] }|null>}
   */
  async getSavedEvents(userId) {
    const user = await User.findById(userId)
      .select('wishlist favorites')
      .populate('wishlist', SAVED_EVENT_SELECT)
      .populate('favorites', SAVED_EVENT_SELECT);

    if (!user) return null;

    return {
      wishlist: (user.wishlist || []).filter(Boolean),
      favorites: (user.favorites || []).filter(Boolean),
    };
  }

  /**
   * Idempotently add an event to a user's wishlist or favorites list.
   * @param {string} userId
   * @param {'wishlist'|'favorites'} listField
   * @param {string} eventId
   * @returns {Promise<{ wishlist: object[], favorites: object[] }|null>}
   */
  async addToSavedList(userId, listField, eventId) {
    const user = await User.findByIdAndUpdate(
      userId,
      { $addToSet: { [listField]: eventId } },
      { returnDocument: 'after' }
    )
      .select('wishlist favorites')
      .populate('wishlist', SAVED_EVENT_SELECT)
      .populate('favorites', SAVED_EVENT_SELECT);

    if (!user) return null;

    return {
      wishlist: (user.wishlist || []).filter(Boolean),
      favorites: (user.favorites || []).filter(Boolean),
    };
  }

  /**
   * Remove an event from a user's wishlist or favorites list.
   * @param {string} userId
   * @param {'wishlist'|'favorites'} listField
   * @param {string} eventId
   * @returns {Promise<{ wishlist: object[], favorites: object[] }|null>}
   */
  async removeFromSavedList(userId, listField, eventId) {
    const user = await User.findByIdAndUpdate(
      userId,
      { $pull: { [listField]: eventId } },
      { returnDocument: 'after' }
    )
      .select('wishlist favorites')
      .populate('wishlist', SAVED_EVENT_SELECT)
      .populate('favorites', SAVED_EVENT_SELECT);

    if (!user) return null;

    return {
      wishlist: (user.wishlist || []).filter(Boolean),
      favorites: (user.favorites || []).filter(Boolean),
    };
  }

  /**
   * Remove a deleted event ID from all users' wishlist and favorites lists.
   * @param {string} eventId
   */
  async removeEventFromAllSavedLists(eventId) {
    await User.updateMany({}, { $pull: { wishlist: eventId, favorites: eventId } });
  }
}

module.exports = UserRepository;
