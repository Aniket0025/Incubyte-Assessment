const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDatabase } = require('../config/db');
const { bootstrapDemoData } = require('../utils/bootstrapDemo.util');

const seed = async () => {
  if (!env.demoAccounts.admin) {
    throw new Error(
      'Missing SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, or SEED_ADMIN_PASSWORD in environment'
    );
  }

  await connectDatabase(env.mongoUri);
  await bootstrapDemoData();
  await mongoose.connection.close();
  console.log('Seed completed.');
};

seed().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.connection.close();
  process.exit(1);
});
