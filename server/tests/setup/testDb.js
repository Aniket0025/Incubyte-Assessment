const mongoose = require('mongoose');

/**
 * Connect Mongoose to the isolated test MongoDB URI provisioned by Jest globalSetup.
 * Uses a unique database name per test suite to ensure complete isolation.
 * @param {string} [dbName]
 */
const connectTestDb = async (dbName = `test_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) => {
  const baseUri = process.env.MONGO_TEST_URI || 'mongodb://127.0.0.1:27017/';
  const normalizedBase = baseUri.endsWith('/') ? baseUri : `${baseUri}/`;
  await mongoose.connect(`${normalizedBase}${dbName}`);
};

/**
 * Clear all collections between test cases.
 */
const clearTestDb = async () => {
  const { collections } = mongoose.connection;
  await Promise.all(
    Object.values(collections).map((collection) => collection.deleteMany({}))
  );
};

/**
 * Drop the suite's test database and close the Mongoose connection.
 */
const closeTestDb = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.dropDatabase();
    await mongoose.connection.close();
  }
};

module.exports = { connectTestDb, clearTestDb, closeTestDb };
