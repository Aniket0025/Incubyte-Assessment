const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const env = require('../config/env');
const { connectDatabase } = require('../config/db');
const User = require('../models/User');
const Event = require('../models/Event');

const daysFromNow = (days, hour = 19) => {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const sampleEvents = (adminId) => [
  {
    eventCode: 'CON-2026-01',
    name: 'Midnight Brass & Strings Ensemble',
    venue: 'Royal Opera Conservatory, Mumbai',
    category: 'concert',
    dateTime: daysFromNow(6, 20),
    ticketPrice: 85,
    seatsAvailable: 64,
    createdBy: adminId,
  },
  {
    eventCode: 'CNF-2026-04',
    name: 'Craftsmanship & Clean Systems Summit',
    venue: 'Bandra Convention Pavilions',
    category: 'conference',
    dateTime: daysFromNow(12, 10),
    ticketPrice: 140,
    seatsAvailable: 120,
    createdBy: adminId,
  },
  {
    eventCode: 'THE-2026-09',
    name: 'The Glass Menagerie — Revival Staging',
    venue: 'Prithvi Repertory Stage',
    category: 'theatre',
    dateTime: daysFromNow(9, 19),
    ticketPrice: 55,
    seatsAvailable: 8,
    createdBy: adminId,
  },
  {
    eventCode: 'SPT-2026-12',
    name: 'Premier Twilight Derby Finals',
    venue: 'National Athletics Arena',
    category: 'sports',
    dateTime: daysFromNow(18, 18),
    ticketPrice: 95,
    seatsAvailable: 210,
    createdBy: adminId,
  },
  {
    eventCode: 'CON-2026-15',
    name: 'Monsoon Acoustic Sessions (Sold Out)',
    venue: 'Blue Note Courtyard',
    category: 'concert',
    dateTime: daysFromNow(14, 21),
    ticketPrice: 60,
    seatsAvailable: 0,
    createdBy: adminId,
  },
];

const seed = async () => {
  const adminName = process.env.SEED_ADMIN_NAME;
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error(
      'Missing SEED_ADMIN_NAME, SEED_ADMIN_EMAIL, or SEED_ADMIN_PASSWORD in server/.env'
    );
  }

  await connectDatabase(env.mongoUri);

  let admin = await User.findOne({ email: adminEmail.toLowerCase().trim() });
  if (!admin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 10);
    admin = await User.create({
      name: adminName.trim(),
      email: adminEmail.toLowerCase().trim(),
      password: hashedPassword,
      role: 'admin',
    });
    console.log(`Seeded admin user: ${admin.email}`);
  } else {
    console.log(`Admin user already exists: ${admin.email}`);
  }

  const userName = process.env.SEED_USER_NAME;
  const userEmail = process.env.SEED_USER_EMAIL;
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (userName && userEmail && userPassword) {
    const normalizedUserEmail = userEmail.toLowerCase().trim();
    const existingPatron = await User.findOne({ email: normalizedUserEmail });
    if (!existingPatron) {
      const hashedPatronPassword = await bcrypt.hash(userPassword, 10);
      await User.create({
        name: userName.trim(),
        email: normalizedUserEmail,
        password: hashedPatronPassword,
        role: 'user',
      });
      console.log(`Seeded demo patron user: ${normalizedUserEmail}`);
    } else {
      console.log(`Demo patron user already exists: ${normalizedUserEmail}`);
    }
  }

  for (const item of sampleEvents(admin._id)) {
    const existing = await Event.findOne({ eventCode: item.eventCode });
    if (!existing) {
      await Event.create(item);
      console.log(`Seeded event: ${item.eventCode} - ${item.name}`);
    }
  }

  await mongoose.connection.close();
  console.log('Seed completed.');
};

seed().catch(async (error) => {
  console.error('Seed failed:', error.message);
  await mongoose.connection.close();
  process.exit(1);
});
