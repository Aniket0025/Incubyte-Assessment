const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Event Endpoints (/api/events)', () => {
  let adminToken;
  let userToken;
  let adminUser;

  const daysFromNow = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    const hashedPassword = await bcrypt.hash('Password123', 10);
    adminUser = await User.create({
      name: 'Admin User',
      email: 'admin@example.com',
      password: hashedPassword,
      role: 'admin',
    });
    const normalUser = await User.create({
      name: 'Standard User',
      email: 'user@example.com',
      password: hashedPassword,
      role: 'user',
    });

    adminToken = signToken({
      userId: adminUser._id.toString(),
      email: adminUser.email,
      role: adminUser.role,
    });
    userToken = signToken({
      userId: normalUser._id.toString(),
      email: normalUser.email,
      role: normalUser.role,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  describe('Authentication & Authorization Guards', () => {
    it('returns 401 when accessing /api/events without token', async () => {
      const res = await request(app).get('/api/events');
      expect(res.status).toBe(401);
    });

    it('returns 403 when non-admin user attempts to create an event', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'EVT-100',
          name: 'Blocked Event',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: daysFromNow(5),
          ticketPrice: 40,
          seatsAvailable: 100,
        });

      expect(res.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('allows Admin to create a new event and rejects duplicate eventCode with 409', async () => {
      const payload = {
        eventCode: 'CON-001',
        name: 'Indie Acoustic Evening',
        venue: 'The Velvet Room',
        category: 'concert',
        dateTime: daysFromNow(10),
        ticketPrice: 45,
        seatsAvailable: 80,
      };

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(payload);

      expect(createRes.status).toBe(201);
      expect(createRes.body.data.eventCode).toBe('CON-001');

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...payload, name: 'Another Concert' });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.message).toMatch(/CON-001/);
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await Event.create([
        {
          eventCode: 'PAST-01',
          name: 'Past Expo',
          venue: 'Old Center',
          category: 'conference',
          dateTime: daysFromNow(-3),
          ticketPrice: 25,
          seatsAvailable: 10,
          createdBy: adminUser._id,
        },
        {
          eventCode: 'CON-01',
          name: 'Jazz Under Stars',
          venue: 'Botanical Garden',
          category: 'concert',
          dateTime: daysFromNow(5),
          ticketPrice: 60,
          seatsAvailable: 100,
          createdBy: adminUser._id,
        },
        {
          eventCode: 'CONF-02',
          name: 'JS Systems Conf',
          venue: 'Tech Hub',
          category: 'conference',
          dateTime: daysFromNow(15),
          ticketPrice: 180,
          seatsAvailable: 200,
          createdBy: adminUser._id,
        },
      ]);
    });

    it('GET /api/events returns only upcoming events sorted by dateTime', async () => {
      const res = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(2);
      expect(res.body.data.map((e) => e.eventCode)).toEqual(['CON-01', 'CONF-02']);
    });

    it('GET /api/events/search filters by name, venue, category, date range, and price range', async () => {
      const byCategory = await request(app)
        .get('/api/events/search?category=concert')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.data).toHaveLength(1);
      expect(byCategory.body.data[0].eventCode).toBe('CON-01');

      const byPrice = await request(app)
        .get('/api/events/search?minPrice=100&maxPrice=200')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.data).toHaveLength(1);
      expect(byPrice.body.data[0].eventCode).toBe('CONF-02');

      const byVenue = await request(app)
        .get('/api/events/search?venue=Botanical')
        .set('Authorization', `Bearer ${userToken}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.data[0].name).toBe('Jazz Under Stars');

      const byDate = await request(app)
        .get(
          `/api/events/search?startDate=${encodeURIComponent(daysFromNow(10))}&endDate=${encodeURIComponent(daysFromNow(20))}`
        )
        .set('Authorization', `Bearer ${userToken}`);
      expect(byDate.status).toBe(200);
      expect(byDate.body.data.map((e) => e.eventCode)).toEqual(['CONF-02']);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows Admin to update and delete events, while enforcing unique eventCode', async () => {
      const evt1 = await Event.create({
        eventCode: 'EVT-A',
        name: 'Drama Play',
        venue: 'Playhouse',
        category: 'theatre',
        dateTime: daysFromNow(8),
        ticketPrice: 55,
        seatsAvailable: 60,
        createdBy: adminUser._id,
      });
      await Event.create({
        eventCode: 'EVT-B',
        name: 'Derby Match',
        venue: 'Stadium',
        category: 'sports',
        dateTime: daysFromNow(12),
        ticketPrice: 90,
        seatsAvailable: 500,
        createdBy: adminUser._id,
      });

      const dupUpdate = await request(app)
        .put(`/api/events/${evt1._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ eventCode: 'EVT-B' });
      expect(dupUpdate.status).toBe(409);

      const okUpdate = await request(app)
        .put(`/api/events/${evt1._id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Drama Play (Encore)', ticketPrice: 65 });
      expect(okUpdate.status).toBe(200);
      expect(okUpdate.body.data.name).toBe('Drama Play (Encore)');
      expect(okUpdate.body.data.ticketPrice).toBe(65);

      const userDel = await request(app)
        .delete(`/api/events/${evt1._id}`)
        .set('Authorization', `Bearer ${userToken}`);
      expect(userDel.status).toBe(403);

      const adminDel = await request(app)
        .delete(`/api/events/${evt1._id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminDel.status).toBe(200);
      expect(await Event.findById(evt1._id)).toBeNull();
    });
  });
});
