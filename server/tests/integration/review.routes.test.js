const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Event Reviews & Ratings Endpoints (/api/events/:id/reviews & /api/reviews/:reviewId)', () => {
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
      name: 'Admin User',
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
      eventCode: 'REV-01',
      name: 'Chamber Jazz Gala',
      venue: 'Conservatory Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 95,
      seatsAvailable: 80,
      createdBy: admin._id,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('requires authentication to view or post reviews', async () => {
    await request(app).get(`/api/events/${sampleEvent._id}/reviews`).expect(401);
    await request(app)
      .post(`/api/events/${sampleEvent._id}/reviews`)
      .send({ rating: 5, comment: 'Great!' })
      .expect(401);
  });

  it('creates reviews, aggregates averageRating & reviewCount on Event, and prevents duplicate review per user', async () => {
    const firstRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/reviews`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        rating: 5,
        title: 'Phenomenal acoustics',
        comment: 'Every note filled the hall beautifully.',
      });

    expect(firstRes.status).toBe(201);
    expect(firstRes.body.data.averageRating).toBe(5);
    expect(firstRes.body.data.reviewCount).toBe(1);
    expect(firstRes.body.data.review.user.name).toBe('Alice Patron');

    // Same user cannot review twice
    const dupRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/reviews`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ rating: 4, comment: 'Duplicate review attempt' });
    expect(dupRes.status).toBe(409);

    // Second user posts a 4-star review -> average becomes 4.5
    const secondRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/reviews`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ rating: 4, comment: 'Very enjoyable evening overall.' });
    expect(secondRes.status).toBe(201);
    expect(secondRes.body.data.averageRating).toBe(4.5);
    expect(secondRes.body.data.reviewCount).toBe(2);

    // Verify GET /api/events/:id/reviews and Event cached stats
    const listRes = await request(app)
      .get(`/api/events/${sampleEvent._id}/reviews`)
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.averageRating).toBe(4.5);
    expect(listRes.body.data.reviewCount).toBe(2);
    expect(listRes.body.data.distribution).toEqual({ 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 });
    expect(listRes.body.data.reviews).toHaveLength(2);

    const updatedEvent = await Event.findById(sampleEvent._id);
    expect(updatedEvent.averageRating).toBe(4.5);
    expect(updatedEvent.reviewCount).toBe(2);
  });

  it('validates rating range and comment length', async () => {
    const badRating = await request(app)
      .post(`/api/events/${sampleEvent._id}/reviews`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ rating: 6, comment: 'Too high rating' });
    expect(badRating.status).toBe(400);

    const shortComment = await request(app)
      .post(`/api/events/${sampleEvent._id}/reviews`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ rating: 4, comment: 'Ok' });
    expect(shortComment.status).toBe(400);
  });

  it('enforces ownership on PUT /api/reviews/:reviewId and allows owner or Admin to DELETE', async () => {
    const created = await request(app)
      .post(`/api/events/${sampleEvent._id}/reviews`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ rating: 3, comment: 'Decent show' });
    const reviewId = created.body.data.review._id;

    // UserTwo cannot edit Alice's review
    await request(app)
      .put(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ rating: 1, comment: 'Hijacked' })
      .expect(403);

    // Alice can update her review -> average updates to 5
    const editRes = await request(app)
      .put(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ rating: 5, title: 'Even better on reflection', comment: 'Loved the second act!' });
    expect(editRes.status).toBe(200);
    expect(editRes.body.data.averageRating).toBe(5);

    // UserTwo cannot delete Alice's review
    await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .expect(403);

    // Admin can delete Alice's review -> stats reset to 0
    const delRes = await request(app)
      .delete(`/api/reviews/${reviewId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data).toMatchObject({ averageRating: 0, reviewCount: 0 });
  });
});
