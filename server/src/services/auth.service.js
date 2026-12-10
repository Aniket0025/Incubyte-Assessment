const bcrypt = require('bcryptjs');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token.util');

const SALT_ROUNDS = 10;

/**
 * Business logic for user registration and authentication.
 */
class AuthService {
  /**
   * @param {import('../repositories/user.repository')} userRepository
   */
  constructor(userRepository) {
    this.userRepository = userRepository;
  }

  /**
   * Format user document into a safe public payload without password.
   * @param {object} user
   * @returns {{ id: string, name: string, email: string, role: string }}
   */
  formatUserResponse(user) {
    return {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }

  /**
   * Register a new standard user account and issue a JWT token.
   * @param {{ name: string, email: string, password: string }} input
   * @returns {Promise<{ token: string, user: object }>}
   */
  async register({ name, email, password }) {
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await this.userRepository.findByEmail(normalizedEmail);

    if (existingUser) {
      throw new AppError('Email is already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const createdUser = await this.userRepository.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      role: 'user',
    });

    const user = this.formatUserResponse(createdUser);
    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    return { token, user };
  }

  /**
   * Authenticate user credentials and issue a JWT token.
   * @param {{ email: string, password: string }} input
   * @returns {Promise<{ token: string, user: object }>}
   */
  async login({ email, password }) {
    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await this.userRepository.findByEmail(normalizedEmail);

    if (!existingUser) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(password, existingUser.password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    const user = this.formatUserResponse(existingUser);
    const token = signToken({ userId: user.id, email: user.email, role: user.role });

    return { token, user };
  }
}

module.exports = AuthService;
