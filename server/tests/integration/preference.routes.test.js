const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Wishlist & Favorites Endpoints (/api/preferences)', () => {
  let adminToken;
  let userOneToken;
  let userTwoToken;
  let eventOne;
  let eventTwo;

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

    eventOne = await Event.create({
      eventCode: 'CON-101',
      name: 'Twilight Strings',
      venue: 'Grand Opera',
      category: 'concert',
      dateTime: daysFromNow(4),
      ticketPrice: 90,
      seatsAvailable: 50,
      createdBy: admin._id,
    });

    eventTwo = await Event.create({
      eventCode: 'THE-202',
      name: 'Stage Revival',
      venue: 'Royal Playhouse',
      category: 'theatre',
      dateTime: daysFromNow(9),
      ticketPrice: 60,
      seatsAvailable: 30,
      createdBy: admin._id,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('requires authentication on /api/preferences', async () => {
    const res = await request(app).get('/api/preferences');
    expect(res.status).toBe(401);
  });

  it('adds and removes events in wishlist and favorites idempotently per user', async () => {
    // Add eventOne to wishlist twice -> should only appear once
    await request(app)
      .post(`/api/preferences/wishlist/${eventOne._id}`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    const addDupRes = await request(app)
      .post(`/api/preferences/wishlist/${eventOne._id}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(addDupRes.status).toBe(200);
    expect(addDupRes.body.data.wishlist).toHaveLength(1);
    expect(addDupRes.body.data.wishlist[0].eventCode).toBe('CON-101');

    // Add eventTwo to favorites
    const favRes = await request(app)
      .post(`/api/preferences/favorites/${eventTwo._id}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(favRes.status).toBe(200);
    expect(favRes.body.data.favorites).toHaveLength(1);
    expect(favRes.body.data.favorites[0].eventCode).toBe('THE-202');

    // UserTwo's preferences remain isolated and empty
    const userTwoRes = await request(app)
      .get('/api/preferences')
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(userTwoRes.status).toBe(200);
    expect(userTwoRes.body.data).toEqual({ wishlist: [], favorites: [] });

    // Remove eventOne from wishlist
    const delRes = await request(app)
      .delete(`/api/preferences/wishlist/${eventOne._id}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.wishlist).toHaveLength(0);
    expect(delRes.body.data.favorites).toHaveLength(1);
  });

  it('returns 404 when adding a non-existent event and cleans up saved lists when an event is deleted', async () => {
    const missingId = '507f1f77bcf86cd799439011';
    const notFoundRes = await request(app)
      .post(`/api/preferences/wishlist/${missingId}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(notFoundRes.status).toBe(404);

    await request(app)
      .post(`/api/preferences/wishlist/${eventOne._id}`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    await request(app)
      .post(`/api/preferences/favorites/${eventOne._id}`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    // Admin deletes eventOne -> userOne's saved lists should no longer reference it
    await request(app)
      .delete(`/api/events/${eventOne._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const prefsRes = await request(app)
      .get('/api/preferences')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(prefsRes.status).toBe(200);
    expect(prefsRes.body.data.wishlist).toEqual([]);
    expect(prefsRes.body.data.favorites).toEqual([]);
  });

  it('rejects unsupported preference list type with 400', async () => {
    const res = await request(app)
      .post(`/api/preferences/unknown/${eventOne._id}`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(res.status).toBe(400);
  });
});
