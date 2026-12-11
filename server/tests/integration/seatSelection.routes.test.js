const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Seat Selection Endpoints (/api/events/:id/seats & /book with seatNumbers)', () => {
  let userOneToken;
  let userTwoToken;
  let sampleEvent;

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

    userOneToken = signToken({ userId: userOne._id.toString(), email: userOne.email, role: 'user' });
    userTwoToken = signToken({ userId: userTwo._id.toString(), email: userTwo.email, role: 'user' });

    sampleEvent = await Event.create({
      eventCode: 'SEAT-01',
      name: 'Chamber Quartet',
      venue: 'Small Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000),
      ticketPrice: 60,
      seatsAvailable: 12,
      createdBy: admin._id,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('returns generated seat map via GET /api/events/:id/seats', async () => {
    const res = await request(app)
      .get(`/api/events/${sampleEvent._id}/seats`)
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalSeats).toBe(12);
    expect(res.body.data.seats).toHaveLength(12);
    expect(res.body.data.seats[0]).toMatchObject({ seatNumber: 'A1', status: 'available' });
    expect(res.body.data.seats[11]).toMatchObject({ seatNumber: 'B2', status: 'available' });
  });

  it('books selected seats, blocks conflicting seat bookings, and releases seats upon cancellation', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ seatNumbers: ['A3', 'B1'] });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.tickets).toBe(2);
    expect(bookRes.body.data.totalPrice).toBe(120);
    expect(bookRes.body.data.seatNumbers).toEqual(['A3', 'B1']);

    // Seat map reflects A3 and B1 as booked
    const mapAfterBook = await request(app)
      .get(`/api/events/${sampleEvent._id}/seats`)
      .set('Authorization', `Bearer ${userTwoToken}`);
    const bookedSeats = mapAfterBook.body.data.seats
      .filter((s) => s.status === 'booked')
      .map((s) => s.seatNumber);
    expect(bookedSeats).toEqual(['A3', 'B1']);
    expect(mapAfterBook.body.data.seatsAvailable).toBe(10);

    // Bob cannot book A3
    const conflictRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ seatNumbers: ['A3', 'A4'] });
    expect(conflictRes.status).toBe(409);

    // Alice cancels -> A3 and B1 become available again
    await request(app)
      .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .expect(200);

    const mapAfterCancel = await request(app)
      .get(`/api/events/${sampleEvent._id}/seats`)
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(mapAfterCancel.body.data.seatsAvailable).toBe(12);
    expect(mapAfterCancel.body.data.bookedSeats).toEqual([]);

    // Bob can now book A3
    await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ seatNumbers: ['A3'] })
      .expect(201);
  });

  it('rejects invalid seatNumbers or mismatched tickets count', async () => {
    await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ tickets: 2, seatNumbers: ['A1'] })
      .expect(400);

    await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ seatNumbers: ['Z99'] })
      .expect(400);
  });

  it('keeps confirmed booking seats locked in seat map even if bookedSeats missed them and across add-seats', async () => {
    const bookRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ seatNumbers: ['A1', 'A2'] })
      .expect(201);

    expect(bookRes.body.data.seatNumbers).toEqual(['A1', 'A2']);

    // Simulate legacy/desynced event document missing bookedSeats while Booking remains confirmed
    await Event.findByIdAndUpdate(sampleEvent._id, { $set: { bookedSeats: [] } });

    const seatMapRes = await request(app)
      .get(`/api/events/${sampleEvent._id}/seats`)
      .set('Authorization', `Bearer ${userTwoToken}`)
      .expect(200);

    expect(seatMapRes.body.data.bookedSeats).toEqual(['A1', 'A2']);
    const a1 = seatMapRes.body.data.seats.find((s) => s.seatNumber === 'A1');
    const a2 = seatMapRes.body.data.seats.find((s) => s.seatNumber === 'A2');
    expect(a1.status).toBe('booked');
    expect(a2.status).toBe('booked');

    // Also block Bob from paying for or re-booking A1 while confirmed booking exists
    await request(app)
      .post('/api/payments/simulate')
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ eventId: sampleEvent._id, seatNumbers: ['A1'], method: 'card', cardLast4: '4242' })
      .expect(409);
  });
});
