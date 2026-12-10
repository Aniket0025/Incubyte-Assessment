const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Sign a JWT token for an authenticated user.
 * @param {{ userId: string, role: string, email: string }} payload
 * @returns {string}
 */
const signToken = (payload) => {
  return jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
};

/**
 * Verify a JWT token and return its decoded payload.
 * @param {string} token
 * @returns {object}
 */
const verifyToken = (token) => {
  return jwt.verify(token, env.jwtSecret);
};

module.exports = { signToken, verifyToken };
