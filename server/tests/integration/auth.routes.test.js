const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Auth Endpoints (/api/auth)', () => {
  beforeAll(async () => {
    await connectTestDb();
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new user and returns 201 with JWT and user details', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123',
      });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.user).toMatchObject({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'user',
      });
      expect(res.body.data.user.password).toBeUndefined();

      const stored = await User.findOne({ email: 'jane@example.com' });
      expect(stored).not.toBeNull();
      expect(stored.password).not.toBe('Password123');
    });

    it('returns 409 when registering with an existing email', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password123',
      });

      const res = await request(app).post('/api/auth/register').send({
        name: 'Jane Two',
        email: 'jane@example.com',
        password: 'Password456',
      });

      expect(res.status).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 when required registration fields are invalid or missing', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'John Smith',
        email: 'john@example.com',
        password: 'Password123',
      });
    });

    it('logs in an existing user and returns 200 with JWT', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'john@example.com',
        password: 'Password123',
      });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.token).toEqual(expect.any(String));
      expect(res.body.data.user.email).toBe('john@example.com');
    });

    it('returns 401 for wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'john@example.com',
        password: 'WrongPassword',
      });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('returns 400 when email or password is missing', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'john@example.com',
      });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });
});
