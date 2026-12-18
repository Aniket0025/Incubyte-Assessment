const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const env = require('../config/env');
const User = require('../models/User');
const Event = require('../models/Event');
const Coupon = require('../models/Coupon');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Ticket = require('../models/Ticket');
const Review = require('../models/Review');
const WaitlistEntry = require('../models/WaitlistEntry');
const Notification = require('../models/Notification');
const TicketRepository = require('../repositories/ticket.repository');
const BookingRepository = require('../repositories/booking.repository');
const TicketService = require('../services/ticket.service');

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
  {
    eventCode: 'THE-2026-18',
    name: 'Courtyard Shakespeare: Twelfth Night',
    venue: 'NCPA Tata Theatre, Nariman Point',
    category: 'theatre',
    dateTime: daysFromNow(22, 19),
    ticketPrice: 750,
    seatsAvailable: 48,
    createdBy: adminId,
  },
  {
    eventCode: 'CNF-2026-21',
    name: 'AI Systems & Cloud Architecture Conclave',
    venue: 'Jio World Convention Centre, BKC',
    category: 'conference',
    dateTime: daysFromNow(27, 9),
    ticketPrice: 2200,
    seatsAvailable: 90,
    createdBy: adminId,
  },
  {
    eventCode: 'SPT-2026-25',
    name: 'All-India Floodlit Badminton Masters',
    venue: 'Indira Gandhi Indoor Stadium',
    category: 'sports',
    dateTime: daysFromNow(16, 17),
    ticketPrice: 650,
    seatsAvailable: 7,
    createdBy: adminId,
  },
  {
    eventCode: 'CON-2026-30',
    name: 'Indie Jazz & Vinyl Evening',
    venue: 'Bluefrog Listening Room, Pune',
    category: 'concert',
    dateTime: daysFromNow(35, 20),
    ticketPrice: 700,
    seatsAvailable: 42,
    createdBy: adminId,
  },
  {
    eventCode: 'THE-2026-32',
    name: 'Monsoon Stories — One-Act Showcase',
    venue: 'Ranga Shankara, Bengaluru',
    category: 'theatre',
    dateTime: daysFromNow(40, 18),
    ticketPrice: 450,
    seatsAvailable: 36,
    createdBy: adminId,
  },
];

const getSampleCoupons = (adminId) => [
  {
    code: 'MARQUEE20',
    description: 'Box office launch offer — 20% off up to ₹500',
    discountType: 'percentage',
    discountValue: 20,
    maxDiscountAmount: 500,
    minOrderAmount: 400,
    minTickets: 1,
    perUserLimit: 3,
    isActive: true,
    createdBy: adminId,
  },
  {
    code: 'STAGE250',
    description: 'Flat ₹250 instant savings on orders above ₹1,200',
    discountType: 'fixed',
    discountValue: 250,
    maxDiscountAmount: null,
    minOrderAmount: 1200,
    minTickets: 1,
    usageLimit: 100,
    perUserLimit: 2,
    isActive: true,
    createdBy: adminId,
  },
  {
    code: 'DUO15',
    description: 'Book 2 or more seats together & save 15%',
    discountType: 'percentage',
    discountValue: 15,
    maxDiscountAmount: 750,
    minOrderAmount: 0,
    minTickets: 2,
    perUserLimit: 2,
    isActive: true,
    createdBy: adminId,
  },
  {
    code: 'THEATRE100',
    description: 'Flat ₹100 off on theatre & stage productions',
    discountType: 'fixed',
    discountValue: 100,
    maxDiscountAmount: null,
    minOrderAmount: 400,
    minTickets: 1,
    applicableCategories: ['theatre'],
    perUserLimit: 2,
    isActive: true,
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

const createSeedBooking = async ({
  user,
  event,
  seatNumbers,
  method,
  maskedDetails,
  couponCode = null,
  discountAmount = 0,
  checkInFirst = false,
  adminDoc = null,
  ticketService,
}) => {
  const ticketsCount = seatNumbers.length;
  const subtotalPrice = Number((event.ticketPrice * ticketsCount).toFixed(2));
  const totalPrice = Number(Math.max(0, subtotalPrice - discountAmount).toFixed(2));
  const transactionId = `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;

  const payment = await Payment.create({
    user: user._id,
    event: event._id,
    subtotalAmount: subtotalPrice,
    discountAmount,
    ...(couponCode ? { couponCode } : {}),
    amount: totalPrice,
    currency: 'INR',
    method,
    maskedDetails,
    transactionId,
    status: 'succeeded',
  });

  const booking = await Booking.create({
    user: user._id,
    event: event._id,
    tickets: ticketsCount,
    seatNumbers,
    subtotalPrice,
    discountAmount,
    ...(couponCode ? { couponCode } : {}),
    totalPrice,
    payment: {
      paymentId: payment._id,
      transactionId: payment.transactionId,
      method: payment.method,
      maskedDetails: payment.maskedDetails,
      paymentStatus: 'paid',
      paidAt: new Date(),
    },
    bookedAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
    status: 'confirmed',
  });

  await Payment.findByIdAndUpdate(payment._id, { booking: booking._id });

  // Sync seat reservation and remaining inventory on Event
  await Event.findByIdAndUpdate(event._id, {
    $addToSet: { bookedSeats: { $each: seatNumbers } },
    $inc: { seatsAvailable: -Math.min(event.seatsAvailable, ticketsCount) },
  });

  const issuedTickets = await ticketService.issueTicketsForBooking(booking, event, user._id);
  if (checkInFirst && issuedTickets.length > 0) {
    await Ticket.findByIdAndUpdate(issuedTickets[0]._id, {
      status: 'checked_in',
      checkedInAt: new Date(Date.now() - 30 * 60 * 1000),
      ...(adminDoc ? { checkedInBy: adminDoc._id } : {}),
    });
  }

  if (couponCode) {
    await Coupon.findOneAndUpdate({ code: couponCode }, { $inc: { usedCount: 1 } });
  }

  return booking;
};

const createSeedCancelledBooking = async ({ user, event, seatNumbers, ticketService }) => {
  const ticketsCount = seatNumbers.length;
  const totalPrice = Number((event.ticketPrice * ticketsCount).toFixed(2));
  const transactionId = `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const paidAt = new Date(Date.now() - 4 * 60 * 60 * 1000);
  const refundedAt = new Date(Date.now() - 60 * 60 * 1000);

  const payment = await Payment.create({
    user: user._id,
    event: event._id,
    subtotalAmount: totalPrice,
    discountAmount: 0,
    amount: totalPrice,
    currency: 'INR',
    method: 'wallet',
    maskedDetails: 'Marquee Wallet (•••• 9104)',
    transactionId,
    status: 'refunded',
    refundedAt,
  });

  const booking = await Booking.create({
    user: user._id,
    event: event._id,
    tickets: ticketsCount,
    seatNumbers,
    subtotalPrice: totalPrice,
    discountAmount: 0,
    totalPrice,
    payment: {
      paymentId: payment._id,
      transactionId: payment.transactionId,
      method: payment.method,
      maskedDetails: payment.maskedDetails,
      paymentStatus: 'refunded',
      paidAt,
      refundedAt,
    },
    bookedAt: paidAt,
    status: 'cancelled',
    cancelledAt: refundedAt,
  });

  await Payment.findByIdAndUpdate(payment._id, { booking: booking._id });
  await ticketService.issueTicketsForBooking(booking, event, user._id);
  await Ticket.updateMany({ booking: booking._id }, { status: 'cancelled' });

  return booking;
};

/**
 * Idempotently feed events, promo coupons, sample bookings/QR tickets, reviews,
 * waitlist entries, and saved wishlist/favorites into MongoDB.
 */
const bootstrapDemoData = async () => {
  let adminDoc = null;
  if (env.demoAccounts.admin) {
    adminDoc = await ensureSeededUser(env.demoAccounts.admin);
  }
  let patronDoc = null;
  if (env.demoAccounts.user) {
    patronDoc = await ensureSeededUser(env.demoAccounts.user);
  }

  const fallbackAdmin = adminDoc || (await User.findOne({ role: 'admin' }));
  if (!fallbackAdmin) return;

  // 1. Seed sample events cleanly by unique eventCode
  const eventsByCode = new Map();
  for (const item of getSampleEvents(fallbackAdmin._id)) {
    let eventDoc = await Event.findOne({ eventCode: item.eventCode });
    if (!eventDoc) {
      eventDoc = await Event.create(item);
    }
    eventsByCode.set(item.eventCode, eventDoc);
  }

  // 2. Seed promo coupons cleanly by unique code
  for (const promo of getSampleCoupons(fallbackAdmin._id)) {
    const exists = await Coupon.findOne({ code: promo.code });
    if (!exists) {
      await Coupon.create(promo);
    }
  }

  const secondaryPatron = await ensureSeededUser({
    name: 'Priya Sharma',
    email: 'priya@boxoffice.local',
    password: env.demoAccounts.user?.password || 'PatronPass@2026',
    role: 'user',
  });
  const primaryPatron = patronDoc || secondaryPatron;

  // 3. Seed realistic bookings, payments & signed QR passes
  const ticketService = new TicketService(new TicketRepository(), new BookingRepository());
  const bookingCount = await Booking.countDocuments();
  if (bookingCount === 0) {
    const concert = eventsByCode.get('CON-2026-01');
    const summit = eventsByCode.get('CNF-2026-04');
    const sports = eventsByCode.get('SPT-2026-12');

    if (concert && concert.seatsAvailable >= 2) {
      await createSeedBooking({
        user: primaryPatron,
        event: concert,
        seatNumbers: ['A1', 'A2'],
        method: 'card',
        maskedDetails: 'Card •••• 4242',
        couponCode: 'MARQUEE20',
        discountAmount: 340,
        checkInFirst: true,
        adminDoc: fallbackAdmin,
        ticketService,
      });
    }

    if (summit && summit.seatsAvailable >= 2) {
      await createSeedBooking({
        user: primaryPatron,
        event: summit,
        seatNumbers: ['B3', 'B4'],
        method: 'upi',
        maskedDetails: 'UPI (aniket@okicici)',
        couponCode: 'DUO15',
        discountAmount: 420,
        checkInFirst: false,
        adminDoc: fallbackAdmin,
        ticketService,
      });
    }

    if (sports && sports.seatsAvailable >= 2) {
      await createSeedBooking({
        user: secondaryPatron,
        event: sports,
        seatNumbers: ['A5', 'A6'],
        method: 'netbanking',
        maskedDetails: 'NetBanking (HDFC Bank)',
        couponCode: 'STAGE250',
        discountAmount: 250,
        checkInFirst: true,
        adminDoc: fallbackAdmin,
        ticketService,
      });
    }
  }

  // Ensure demo confirmed booking on Indie Jazz & sample cancelled/refunded booking on Monsoon Stories
  const indieJazz = eventsByCode.get('CON-2026-30');
  if (indieJazz && indieJazz.seatsAvailable >= 2) {
    const hasJazzBooking = await Booking.exists({ event: indieJazz._id });
    if (!hasJazzBooking) {
      await createSeedBooking({
        user: primaryPatron,
        event: indieJazz,
        seatNumbers: ['C1', 'C2'],
        method: 'wallet',
        maskedDetails: 'Marquee Wallet (•••• 9104)',
        couponCode: 'MARQUEE20',
        discountAmount: 280,
        checkInFirst: false,
        adminDoc: fallbackAdmin,
        ticketService,
      });
    }
  }

  const monsoonStories = eventsByCode.get('THE-2026-32');
  if (monsoonStories) {
    const hasCancelledSample = await Booking.exists({ status: 'cancelled' });
    if (!hasCancelledSample) {
      await createSeedCancelledBooking({
        user: primaryPatron,
        event: monsoonStories,
        seatNumbers: ['B1'],
        ticketService,
      });
    }
  }

  // 4. Seed initial reviews & rating stats idempotently
  const concert = eventsByCode.get('CON-2026-01');
  const summit = eventsByCode.get('CNF-2026-04');
  const theatre = eventsByCode.get('THE-2026-09');

  const seedReviews = [
    concert && {
      event: concert._id,
      user: secondaryPatron._id,
      rating: 5,
      title: 'Stunning hall acoustics',
      comment:
        'Every brass solo echoed cleanly across the conservatory. QR gate check-in took under three seconds.',
    },
    concert && {
      event: concert._id,
      user: primaryPatron._id,
      rating: 5,
      title: 'Seamless front-row seat booking',
      comment:
        'Picking exact A1 & A2 seats on the map and applying MARQUEE20 made checkout effortless.',
    },
    summit && {
      event: summit._id,
      user: secondaryPatron._id,
      rating: 4,
      title: 'Insightful systems engineering tracks',
      comment:
        'Great keynote lineup on clean architecture and reliable distributed deployments.',
    },
    theatre && {
      event: theatre._id,
      user: primaryPatron._id,
      rating: 5,
      title: 'Intimate and memorable staging',
      comment:
        'Prithvi Repertory keeps every seat close to the stage. Grab the last few seats before it sells out.',
    },
    indieJazz && {
      event: indieJazz._id,
      user: secondaryPatron._id,
      rating: 5,
      title: 'Warm vinyl atmosphere',
      comment: 'Cozy seating, crisp sax sets, and fast QR entry at the door.',
    },
    monsoonStories && {
      event: monsoonStories._id,
      user: primaryPatron._id,
      rating: 4,
      title: 'Sharp writing and direction',
      comment: 'Three tight one-act plays with memorable performances.',
    },
  ].filter(Boolean);

  for (const rev of seedReviews) {
    await Review.findOneAndUpdate(
      { event: rev.event, user: rev.user },
      { $setOnInsert: rev },
      { upsert: true }
    );
  }

  // Recompute averageRating and reviewCount accurately for seeded events
  const stats = await Review.aggregate([
    {
      $group: {
        _id: '$event',
        reviewCount: { $sum: 1 },
        averageRating: { $avg: '$rating' },
      },
    },
  ]);
  for (const row of stats) {
    await Event.findByIdAndUpdate(row._id, {
      reviewCount: row.reviewCount,
      averageRating: Math.round(row.averageRating * 10) / 10,
    });
  }

  // 5. Seed waitlist queue entries on sold-out concert idempotently
  const soldOutConcert = eventsByCode.get('CON-2026-15');
  if (soldOutConcert) {
    await WaitlistEntry.findOneAndUpdate(
      { event: soldOutConcert._id, user: primaryPatron._id },
      {
        $setOnInsert: {
          event: soldOutConcert._id,
          user: primaryPatron._id,
          ticketsRequested: 2,
          status: 'waiting',
        },
      },
      { upsert: true }
    );
    await WaitlistEntry.findOneAndUpdate(
      { event: soldOutConcert._id, user: secondaryPatron._id },
      {
        $setOnInsert: {
          event: soldOutConcert._id,
          user: secondaryPatron._id,
          ticketsRequested: 1,
          status: 'waiting',
        },
      },
      { upsert: true }
    );
  }

  // 6. Seed an initial seat-availability alert if none exist
  if (theatre && (await Notification.countDocuments()) === 0) {
    await Notification.create({
      user: primaryPatron._id,
      event: theatre._id,
      type: 'waitlist_available',
      title: `Seats opened for ${theatre.name}`,
      message: `${theatre.seatsAvailable} seats are now open for ${theatre.eventCode}. Book before they sell out.`,
      seatsAvailable: theatre.seatsAvailable,
      read: false,
    });
  }

  // 7. Seed starter wishlist/favorites on primary demo patron if empty
  const refreshedPatron = await User.findById(primaryPatron._id);
  if (
    refreshedPatron &&
    refreshedPatron.wishlist.length === 0 &&
    refreshedPatron.favorites.length === 0 &&
    concert &&
    theatre &&
    summit
  ) {
    await User.findByIdAndUpdate(refreshedPatron._id, {
      $addToSet: {
        wishlist: { $each: [theatre._id, summit._id] },
        favorites: { $each: [concert._id, theatre._id] },
      },
    });
  }
};

module.exports = {
  getSampleEvents,
  ensureSeededUser,
  bootstrapDemoData,
};
