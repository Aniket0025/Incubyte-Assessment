const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Waitlist & Seat Notification Endpoints', () => {
  let adminToken;
  let userOneToken;
  let userTwoToken;
  let soldOutEvent;
  let openEvent;

  const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    const password = await bcrypt.hash('Password123', 10);
    const admin = await User.create({
      name: 'Admin',
      email: 'admin@example.com',
      password,
      role: 'admin',
    });
    const userOne = await User.create({
      name: 'Alice',
      email: 'alice@example.com',
      password,
      role: 'user',
    });
    const userTwo = await User.create({
      name: 'Bob',
      email: 'bob@example.com',
      password,
      role: 'user',
    });

    adminToken = signToken({ userId: admin._id.toString(), email: admin.email, role: 'admin' });
    userOneToken = signToken({ userId: userOne._id.toString(), email: userOne.email, role: 'user' });
    userTwoToken = signToken({ userId: userTwo._id.toString(), email: userTwo.email, role: 'user' });

    soldOutEvent = await Event.create({
      eventCode: 'WL-FULL',
      name: 'Sold Out Jazz',
      venue: 'Blue Note',
      category: 'concert',
      dateTime: daysFromNow(6),
      ticketPrice: 80,
      seatsAvailable: 0,
      createdBy: admin._id,
    });

    openEvent = await Event.create({
      eventCode: 'WL-OPEN',
      name: 'Open Theatre Night',
      venue: 'Playhouse',
      category: 'theatre',
      dateTime: daysFromNow(8),
      ticketPrice: 50,
      seatsAvailable: 5,
      createdBy: admin._id,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('allows joining waitlist when sold out, rejects when seats are available, and prevents duplicate active entries', async () => {
    await request(app)
      .post(`/api/events/${openEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketsRequested: 1 })
      .expect(400);

    const joinRes1 = await request(app)
      .post(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketsRequested: 2 });
    expect(joinRes1.status).toBe(201);
    expect(joinRes1.body.data.position).toBe(1);

    const joinRes2 = await request(app)
      .post(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ ticketsRequested: 1 });
    expect(joinRes2.status).toBe(201);
    expect(joinRes2.body.data.position).toBe(2);

    // Duplicate join rejected
    await request(app)
      .post(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketsRequested: 1 })
      .expect(409);

    // Admin can inspect waitlist queue
    const adminQueue = await request(app)
      .get(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminQueue.status).toBe(200);
    expect(adminQueue.body.data).toHaveLength(2);

    // Non-admin cannot view full waitlist queue
    await request(app)
      .get(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(403);
  });

  it('notifies waitlisted patrons when Admin adds seats and supports mark-read notifications', async () => {
    await request(app)
      .post(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketsRequested: 2 })
      .expect(201);

    // Admin adds 10 seats -> triggers notification for Alice
    const addSeatsRes = await request(app)
      .post(`/api/events/${soldOutEvent._id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 10 });
    expect(addSeatsRes.status).toBe(200);

    const notifRes = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.unreadCount).toBe(1);
    expect(notifRes.body.data.notifications[0].event.eventCode).toBe('WL-FULL');
    expect(notifRes.body.data.notifications[0].message).toMatch(/10 seat/i);

    const notifId = notifRes.body.data.notifications[0]._id;

    // Mark notification as read
    const readRes = await request(app)
      .patch(`/api/notifications/${notifId}/read`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(readRes.status).toBe(200);
    expect(readRes.body.data.read).toBe(true);

    // Alice's waitlist entry shows status 'notified', then 'fulfilled' after booking
    const myWaitlist = await request(app)
      .get('/api/waitlist/me')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(myWaitlist.status).toBe(200);
    expect(myWaitlist.body.data[0].status).toBe('notified');

    await request(app)
      .post(`/api/events/${soldOutEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2 })
      .expect(201);

    const afterBookWaitlist = await request(app)
      .get('/api/waitlist/me')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(afterBookWaitlist.body.data).toHaveLength(0);
  });

  it('notifies waitlisted patrons when a booking is cancelled on a sold-out event', async () => {
    // Alice books all 5 seats of openEvent -> now sold out (0 seats)
    const bookRes = await request(app)
      .post(`/api/events/${openEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 5 });
    expect(bookRes.status).toBe(201);

    // Bob joins waitlist for 2 tickets
    await request(app)
      .post(`/api/events/${openEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ ticketsRequested: 2 })
      .expect(201);

    // Alice cancels her 5-ticket booking -> 5 seats restored -> Bob receives notification!
    await request(app)
      .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    const bobNotifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(bobNotifs.status).toBe(200);
    expect(bobNotifs.body.data.unreadCount).toBe(1);
    expect(bobNotifs.body.data.notifications[0].event.eventCode).toBe('WL-OPEN');
  });

  it('allows user to leave waitlist', async () => {
    await request(app)
      .post(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ ticketsRequested: 1 })
      .expect(201);

    await request(app)
      .delete(`/api/events/${soldOutEvent._id}/waitlist`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    const res = await request(app)
      .get('/api/waitlist/me')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(res.body.data).toHaveLength(0);
  });
});
