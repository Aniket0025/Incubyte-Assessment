const fs = require('fs');
const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async () => {
  const systemBinary = '/usr/bin/mongod';
  const options = fs.existsSync(systemBinary)
    ? { binary: { systemBinary, version: '8.0.29' } }
    : {};

  const mongoServer = await MongoMemoryServer.create(options);
  process.env.MONGO_TEST_URI = mongoServer.getUri();
  globalThis.__MONGOD__ = mongoServer;
};
