const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const WaitlistEntry = require('../../src/models/WaitlistEntry');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Admin Analytics Endpoint (GET /api/admin/analytics)', () => {
  let adminToken;
  let userToken;
  let adminUser;
  let patronUser;

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    const password = await bcrypt.hash('Password123', 10);
    adminUser = await User.create({
      name: 'Admin',
      email: 'admin@example.com',
      password,
      role: 'admin',
    });
    patronUser = await User.create({
      name: 'Alice',
      email: 'alice@example.com',
      password,
      role: 'user',
    });

    adminToken = signToken({ userId: adminUser._id.toString(), email: adminUser.email, role: 'admin' });
    userToken = signToken({ userId: patronUser._id.toString(), email: patronUser.email, role: 'user' });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('rejects unauthenticated (401) and non-admin (403) requests', async () => {
    await request(app).get('/api/admin/analytics').expect(401);
    await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${userToken}`)
      .expect(403);
  });

  it('computes live revenue, occupancy, cancellation rate, category breakdown, waitlist, and check-ins', async () => {
    const concert = await Event.create({
      eventCode: 'AN-CON-1',
      name: 'Jazz Gala',
      venue: 'Opera Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 100,
      seatsAvailable: 10,
      createdBy: adminUser._id,
    });

    const theatre = await Event.create({
      eventCode: 'AN-THE-2',
      name: 'Sold Out Play',
      venue: 'Stage One',
      category: 'theatre',
      dateTime: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      ticketPrice: 50,
      seatsAvailable: 0,
      createdBy: adminUser._id,
    });

    // Waitlist entry on sold-out theatre event
    await WaitlistEntry.create({
      event: theatre._id,
      user: patronUser._id,
      ticketsRequested: 2,
      status: 'waiting',
    });

    // Book 3 tickets on concert ($300), then book 2 tickets ($200) and cancel the second booking
    const book1 = await request(app)
      .post(`/api/events/${concert._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 })
      .expect(201);

    const book2 = await request(app)
      .post(`/api/events/${concert._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })
      .expect(201);

    await request(app)
      .post(`/api/bookings/${book2.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    // Check in 1 ticket from book1
    const ticketsRes = await request(app)
      .get(`/api/bookings/${book1.body.data._id}/tickets`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);

    await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: ticketsRes.body.data[0].ticketCode })
      .expect(200);

    const res = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);

    const {
      overview,
      revenueByCategory,
      topEvents,
      bookingTrend,
      recentBookings,
      paymentBreakdown,
      attentionEvents,
    } = res.body.data;

    expect(overview).toMatchObject({
      totalRevenue: 300,
      confirmedBookings: 1,
      cancelledBookings: 1,
      cancellationRate: 50,
      ticketsSold: 3,
      seatsAvailable: 7,
      occupancyRate: 30,
      totalEvents: 2,
      upcomingEvents: 2,
      soldOutEvents: 1,
      totalPatrons: 1,
      activeWaitlistRequests: 1,
      ticketsCheckedIn: 1,
      validTicketsPendingEntry: 2,
      refundedAmount: 0,
      failedPaymentsCount: 0,
    });

    expect(Array.isArray(paymentBreakdown)).toBe(true);
    expect(attentionEvents.some((e) => e.eventCode === 'AN-THE-2' && e.waitlistCount === 1)).toBe(
      true
    );

    expect(revenueByCategory).toHaveLength(1);
    expect(revenueByCategory[0]).toMatchObject({
      category: 'concert',
      revenue: 300,
      ticketsSold: 3,
    });

    expect(topEvents[0]).toMatchObject({
      eventCode: 'AN-CON-1',
      revenue: 300,
      ticketsSold: 3,
    });
    expect(bookingTrend.length).toBeGreaterThanOrEqual(1);
    expect(recentBookings).toHaveLength(2);
  });
});
