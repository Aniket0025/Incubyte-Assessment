const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Digital QR Tickets & Admin Verification Endpoints', () => {
  let adminToken;
  let userOneToken;
  let userTwoToken;
  let sampleEvent;

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    const password = await bcrypt.hash('Password123', 10);
    const admin = await User.create({
      name: 'Box Office Admin',
      email: 'admin@example.com',
      password,
      role: 'admin',
    });
    const userOne = await User.create({
      name: 'Alice Patron',
      email: 'alice@example.com',
      password,
      role: 'user',
    });
    const userTwo = await User.create({
      name: 'Bob Patron',
      email: 'bob@example.com',
      password,
      role: 'user',
    });

    adminToken = signToken({ userId: admin._id.toString(), email: admin.email, role: 'admin' });
    userOneToken = signToken({ userId: userOne._id.toString(), email: userOne.email, role: 'user' });
    userTwoToken = signToken({ userId: userTwo._id.toString(), email: userTwo.email, role: 'user' });

    sampleEvent = await Event.create({
      eventCode: 'QR-2026-01',
      name: 'Symphony Premiere',
      venue: 'Royal Opera Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 110,
      seatsAvailable: 20,
      createdBy: admin._id,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('issues unique QR digital tickets on booking and allows owner to fetch them', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ seatNumbers: ['A1', 'A2'] });

    expect(bookRes.status).toBe(201);
    const bookingId = bookRes.body.data._id;

    // Another user cannot view Alice's digital tickets
    await request(app)
      .get(`/api/bookings/${bookingId}/tickets`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .expect(403);

    const ticketsRes = await request(app)
      .get(`/api/bookings/${bookingId}/tickets`)
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(ticketsRes.status).toBe(200);
    expect(ticketsRes.body.data).toHaveLength(2);

    const [t1, t2] = ticketsRes.body.data;
    expect(t1.ticketCode).not.toBe(t2.ticketCode);
    expect(t1.qrToken).not.toBe(t2.qrToken);
    expect(t1.qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
    expect(t1.seatNumber).toBe('A1');
    expect(t2.seatNumber).toBe('A2');
    expect(t1.status).toBe('valid');
  });

  it('allows Admin to verify and check in a digital ticket via qrToken or ticketCode, and blocks reuse or non-admin verification', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 });
    const bookingId = bookRes.body.data._id;

    const ticketsRes = await request(app)
      .get(`/api/bookings/${bookingId}/tickets`)
      .set('Authorization', `Bearer ${userOneToken}`);
    const ticket = ticketsRes.body.data[0];

    // Standard user cannot verify tickets
    await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ code: ticket.qrToken })
      .expect(403);

    // Admin verifies via qrToken -> checked_in
    const verifyRes = await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: ticket.qrToken });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.status).toBe('checked_in');
    expect(verifyRes.body.data.user.name).toBe('Alice Patron');
    expect(verifyRes.body.data.event.eventCode).toBe('QR-2026-01');

    // Re-scanning the same ticketCode is rejected with 409
    const reuseRes = await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: ticket.ticketCode });
    expect(reuseRes.status).toBe(409);

    // Cannot cancel a booking once its ticket is checked in
    await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(400);
  });

  it('invalidates digital tickets when a booking is cancelled', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 1 });
    const bookingId = bookRes.body.data._id;

    const ticketsRes = await request(app)
      .get(`/api/bookings/${bookingId}/tickets`)
      .set('Authorization', `Bearer ${userOneToken}`);
    const ticket = ticketsRes.body.data[0];

    await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    const verifyCancelled = await request(app)
      .post('/api/tickets/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: ticket.ticketCode });
    expect(verifyCancelled.status).toBe(400);
  });
});
