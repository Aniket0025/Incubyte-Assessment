const User = require('../models/User');

/**
 * Data access layer for User persistence.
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
}

module.exports = UserRepository;
