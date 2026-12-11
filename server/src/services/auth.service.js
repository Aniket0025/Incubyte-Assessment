const bcrypt = require('bcryptjs');
const env = require('../config/env');
const AppError = require('../utils/AppError');
const { signToken } = require('../utils/token.util');
const { ensureSeededUser } = require('../utils/bootstrapDemo.util');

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

  /**
   * Return safe public metadata for configured demo accounts (no passwords exposed).
   * @returns {Array<{ id: string, role: string, label: string, subtitle: string, email: string }>}
   */
  getAvailableDemoAccounts() {
    const accounts = [];
    if (env.demoAccounts?.user) {
      accounts.push({
        id: 'patron',
        role: 'USER',
        label: env.demoAccounts.user.name || 'Aniket',
        subtitle: 'Browse shows, book seats, apply promos & view QR passes',
        email: env.demoAccounts.user.email,
      });
    }
    if (env.demoAccounts?.admin) {
      accounts.push({
        id: 'admin',
        role: 'ADMIN',
        label: env.demoAccounts.admin.name || 'Box Office Admin',
        subtitle: 'Analytics studio, event inventory, coupons & Gate QR verifier',
        email: env.demoAccounts.admin.email,
      });
    }
    return accounts;
  }

  /**
   * Sign in directly to a configured demo role (`user` or `admin`).
   * Idempotently ensures the seeded user exists in MongoDB first.
   * @param {string} requestedRole
   * @returns {Promise<{ token: string, user: object }>}
   */
  async demoLogin(requestedRole) {
    const normalizedRole = String(requestedRole || '').trim().toLowerCase();
    if (!['user', 'admin'].includes(normalizedRole)) {
      throw new AppError('Demo role must be "user" or "admin"', 400);
    }

    const config = env.demoAccounts?.[normalizedRole];
    if (!config) {
      throw new AppError(
        `Demo ${normalizedRole} account is not configured on the server`,
        404
      );
    }

    let account = await this.userRepository.findByEmail(config.email);
    if (!account) {
      account = await ensureSeededUser(config);
    }

    const user = this.formatUserResponse(account);
    const token = signToken({ userId: user.id, email: user.email, role: user.role });
    return { token, user };
  }
}

module.exports = AuthService;
