const mongoose = require('mongoose');
const env = require('./env');

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} [uri] - Optional connection string override.
 * @returns {Promise<typeof mongoose>}
 */
const connectDatabase = async (uri = env.mongoUri) => {
  return mongoose.connect(uri);
};

module.exports = { connectDatabase };
