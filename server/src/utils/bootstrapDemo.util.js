const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const Event = require('../models/Event');
const Coupon = require('../models/Coupon');

const daysFromNow = (days, hour = 19) => {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setHours(hour, 0, 0, 0);
  return date;
};

const getSampleEvents = (adminId) => [
  {
    eventCode: 'CON-2026-01',
    name: 'Midnight Brass & Strings Ensemble',
    venue: 'Royal Opera Conservatory, Mumbai',
    category: 'concert',
    dateTime: daysFromNow(6, 20),
    ticketPrice: 850,
    seatsAvailable: 64,
    createdBy: adminId,
  },
  {
    eventCode: 'CNF-2026-04',
    name: 'Craftsmanship & Clean Systems Summit',
    venue: 'Bandra Convention Pavilions',
    category: 'conference',
    dateTime: daysFromNow(12, 10),
    ticketPrice: 1400,
    seatsAvailable: 120,
    createdBy: adminId,
  },
  {
    eventCode: 'THE-2026-09',
    name: 'The Glass Menagerie — Revival Staging',
    venue: 'Prithvi Repertory Stage',
    category: 'theatre',
    dateTime: daysFromNow(9, 19),
    ticketPrice: 550,
    seatsAvailable: 8,
    createdBy: adminId,
  },
  {
    eventCode: 'SPT-2026-12',
    name: 'Premier Twilight Derby Finals',
    venue: 'National Athletics Arena',
    category: 'sports',
    dateTime: daysFromNow(18, 18),
    ticketPrice: 950,
    seatsAvailable: 210,
    createdBy: adminId,
  },
  {
    eventCode: 'CON-2026-15',
    name: 'Monsoon Acoustic Sessions (Sold Out)',
    venue: 'Blue Note Courtyard',
    category: 'concert',
    dateTime: daysFromNow(14, 21),
    ticketPrice: 600,
    seatsAvailable: 0,
    createdBy: adminId,
  },
];

/**
 * Idempotently ensure a seeded demo/admin user exists in MongoDB.
 * @param {{ name: string, email: string, password: string, role: 'user' | 'admin' }} config
 * @returns {Promise<object>}
 */
const ensureSeededUser = async (config) => {
  const existing = await User.findOne({ email: config.email });
  if (existing) return existing;

  const hashedPassword = await bcrypt.hash(config.password, 10);
  return User.create({
    name: config.name,
    email: config.email,
    password: hashedPassword,
    role: config.role,
  });
};

/**
 * Automatically ensure configured demo accounts and initial sample catalog exist when booting.
 * Safe for repeated runs; never duplicates users, events, or coupons.
 */
const bootstrapDemoData = async () => {
  let adminDoc = null;
  if (env.demoAccounts.admin) {
    adminDoc = await ensureSeededUser(env.demoAccounts.admin);
  }
  if (env.demoAccounts.user) {
    await ensureSeededUser(env.demoAccounts.user);
  }

  const fallbackAdmin = adminDoc || (await User.findOne({ role: 'admin' }));
  if (!fallbackAdmin) return;

  const eventCount = await Event.countDocuments();
  if (eventCount === 0) {
    for (const item of getSampleEvents(fallbackAdmin._id)) {
      const exists = await Event.findOne({ eventCode: item.eventCode });
      if (!exists) {
        await Event.create(item);
      }
    }
  }

  const couponCount = await Coupon.countDocuments();
  if (couponCount === 0) {
    await Coupon.create({
      code: 'MARQUEE20',
      description: 'Box office launch offer — 20% off up to ₹500',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscountAmount: 500,
      minOrderAmount: 400,
      minTickets: 1,
      perUserLimit: 3,
      isActive: true,
      createdBy: fallbackAdmin._id,
    });
  }
};

module.exports = {
  getSampleEvents,
  ensureSeededUser,
  bootstrapDemoData,
};
