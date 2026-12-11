const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Payment = require('../../src/models/Payment');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Payment Simulation & Refund Endpoints (/api/payments)', () => {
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
      eventCode: 'PAY-2026-01',
      name: 'Orchestra Gala',
      venue: 'Symphony Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 75,
      seatsAvailable: 10,
      createdBy: admin._id,
    });
  });

  afterEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await closeTestDb();
  });

  it('simulates payment, links it to booking, and automatically refunds on cancellation', async () => {
    // 1. Simulate card payment for 2 seats ($150)
    const payRes = await request(app)
      .post('/api/payments/simulate')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        eventId: sampleEvent._id,
        seatNumbers: ['A1', 'A2'],
        method: 'card',
        cardLast4: '4242',
        cardHolder: 'Alice Patron',
      });

    expect(payRes.status).toBe(201);
    expect(payRes.body.data.status).toBe('succeeded');
    expect(payRes.body.data.amount).toBe(150);
    expect(payRes.body.data.transactionId).toMatch(/^PAY-/);

    const paymentId = payRes.body.data._id;

    // 2. Book with paymentId
    const bookRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        seatNumbers: ['A1', 'A2'],
        paymentId,
      });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data.payment).toMatchObject({
      transactionId: payRes.body.data.transactionId,
      method: 'card',
      paymentStatus: 'paid',
    });

    // Cannot reuse the same paymentId for a second booking
    const reuseRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        seatNumbers: ['A3', 'A4'],
        paymentId,
      });
    expect(reuseRes.status).toBe(409);

    // 3. Cancel booking -> payment automatically transitions to refunded
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookRes.body.data._id}/cancel`)
      .set('Authorization', `Bearer ${userOneToken}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.payment.paymentStatus).toBe('refunded');

    const storedPayment = await Payment.findById(paymentId);
    expect(storedPayment.status).toBe('refunded');
    expect(storedPayment.refundedAt).toBeTruthy();

    // 4. GET /api/payments/me returns Alice's transaction history only
    const myPayments = await request(app)
      .get('/api/payments/me')
      .set('Authorization', `Bearer ${userOneToken}`);
    expect(myPayments.status).toBe(200);
    expect(myPayments.body.data).toHaveLength(1);
    expect(myPayments.body.data[0].status).toBe('refunded');

    const bobPayments = await request(app)
      .get('/api/payments/me')
      .set('Authorization', `Bearer ${userTwoToken}`);
    expect(bobPayments.body.data).toHaveLength(0);
  });

  it('rejects declined payment simulation with 402 without modifying event seats', async () => {
    const declineRes = await request(app)
      .post('/api/payments/simulate')
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({
        eventId: sampleEvent._id,
        tickets: 2,
        method: 'upi',
        upiId: 'alice@upi',
        simulateOutcome: 'decline',
      });

    expect(declineRes.status).toBe(402);
    expect(declineRes.body.success).toBe(false);

    const refreshedEvent = await Event.findById(sampleEvent._id);
    expect(refreshedEvent.seatsAvailable).toBe(10);
  });

  it('rejects POST /api/payments/simulate with 409 when any requested seat is already booked', async () => {
    await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userOneToken}`)
      .send({ seatNumbers: ['A1', 'A2'] })
      .expect(201);

    const conflictPay = await request(app)
      .post('/api/payments/simulate')
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({
        eventId: sampleEvent._id,
        seatNumbers: ['A2', 'A3'],
        method: 'card',
        cardLast4: '4242',
      });

    expect(conflictPay.status).toBe(409);
    expect(conflictPay.body.success).toBe(false);

    const bobPayments = await Payment.find({});
    expect(bobPayments).toHaveLength(0);
  });
});
