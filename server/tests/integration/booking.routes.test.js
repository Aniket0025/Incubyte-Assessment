const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Booking & Seat Endpoints (/api/events/:id/* & /api/bookings/*)', () => {
  let adminUser;
  let userOne;
  let userTwo;
  let adminToken;
  let userOneToken;
  let userTwoToken;
  let upcomingEvent;
  let pastEvent;

  const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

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
    userOne = await User.create({
      name: 'User One',
      email: 'one@example.com',
      password,
      role: 'user',
    });
    userTwo = await User.create({
      name: 'User Two',
      email: 'two@example.com',
      password,
      role: 'user',
    });

    adminToken = signToken({ userId: adminUser._id.toString(), email: adminUser.email, role: 'admin' });
    userOneToken = signToken({ userId: userOne._id.toString(), email: userOne.email, role: 'user' });
    userTwoToken = signToken({ userId: userTwo._id.toString(), email: userTwo.email, role: 'user' });

    upcomingEvent = await Event.create({
      eventCode: 'LIVE-01',
      name: 'Acoustic Sessions',
      venue: 'Harmony Hall',
      category: 'concert',
      dateTime: daysFromNow(7),
      ticketPrice: 120,
      seatsAvailable: 10,
      createdBy: adminUser._id,
    });

    pastEvent = await Event.create({
      eventCode: 'PAST-01',
      name: 'Yesterday Gala',
      venue: 'Town Hall',
      category: 'theatre',
      dateTime: daysFromNow(-1),
      ticketPrice: 50,
      seatsAvailable: 10,
      createdBy: adminUser._id,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  describe('POST /api/events/:id/book', () => {
    it('books tickets, stores totalPrice snapshot, sets status confirmed, and reduces seatsAvailable', async () => {
      const res = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({
        tickets: 3,
        totalPrice: 360,
        status: 'confirmed',
      });

      const refreshedEvent = await Event.findById(upcomingEvent._id);
      expect(refreshedEvent.seatsAvailable).toBe(7);
    });

    it('rejects invalid ticket counts (0, negative, decimal, > seatsAvailable) without changing seats', async () => {
      for (const tickets of [0, -1, 1.5, 11]) {
        const res = await request(app)
          .post(`/api/events/${upcomingEvent._id}/book`)
          .set('Authorization', `Bearer ${userOneToken}`)
          .send({ tickets });

        expect([400, 409]).toContain(res.status);
        expect(res.body.success).toBe(false);
      }

      const refreshedEvent = await Event.findById(upcomingEvent._id);
      expect(refreshedEvent.seatsAvailable).toBe(10);
    });

    it('enforces max 5 tickets per booking and per user per event (restoring allowance on cancel)', async () => {
      const overSingleRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 6 });
      expect(overSingleRes.status).toBe(400);

      const overSeatsRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ seatNumbers: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'] });
      expect(overSeatsRes.status).toBe(400);

      const firstRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });
      expect(firstRes.status).toBe(201);

      const secondOverRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 3 });
      expect(secondOverRes.status).toBe(400);

      // Cancel first booking -> quota frees up so user can book 5
      await request(app)
        .post(`/api/bookings/${firstRes.body.data._id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .expect(200);

      const afterCancelRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 5 });
      expect(afterCancelRes.status).toBe(201);
    });

    it('rejects booking a past event with 400', async () => {
      const res = await request(app)
        .post(`/api/events/${pastEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 1 });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('allows Admin to add seats and blocks standard users with 403', async () => {
      const userAttempt = await request(app)
        .post(`/api/events/${upcomingEvent._id}/add-seats`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ seats: 25 });
      expect(userAttempt.status).toBe(403);

      const adminRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 50 });
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.data.seatsAvailable).toBe(60);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('returns only the logged-in user bookings', async () => {
      await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 2 });

      await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userTwoToken}`)
        .send({ tickets: 1 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(res.body.data[0].tickets).toBe(2);
      expect(res.body.data[0].event.eventCode).toBe('LIVE-01');
    });

    it('allows booking owner to cancel before start, restores seats, and prevents double cancel or other-user cancel', async () => {
      const bookRes = await request(app)
        .post(`/api/events/${upcomingEvent._id}/book`)
        .set('Authorization', `Bearer ${userOneToken}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.data._id;

      const otherCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userTwoToken}`);
      expect(otherCancel.status).toBe(403);

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.data.status).toBe('cancelled');

      const refreshedEvent = await Event.findById(upcomingEvent._id);
      expect(refreshedEvent.seatsAvailable).toBe(10);

      const doubleCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);
      expect(doubleCancel.status).toBe(409);
    });

    it('rejects cancellation once the event has already started', async () => {
      const startedBooking = await Booking.create({
        user: userOne._id,
        event: pastEvent._id,
        tickets: 2,
        totalPrice: 100,
        status: 'confirmed',
      });

      const res = await request(app)
        .post(`/api/bookings/${startedBooking._id}/cancel`)
        .set('Authorization', `Bearer ${userOneToken}`);

      expect(res.status).toBe(400);
    });
  });
});
