const request = require('supertest');
const bcrypt = require('bcryptjs');
const app = require('../../src/app');
const User = require('../../src/models/User');
const Event = require('../../src/models/Event');
const Booking = require('../../src/models/Booking');
const Payment = require('../../src/models/Payment');
const { signToken } = require('../../src/utils/token.util');
const { connectTestDb, clearTestDb, closeTestDb } = require('../setup/testDb');

describe('Coupon & Discount Endpoints (/api/coupons & Checkout Integration)', () => {
  let adminToken;
  let userToken;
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
    const alice = await User.create({
      name: 'Alice',
      email: 'alice@example.com',
      password,
      role: 'user',
    });
    const bob = await User.create({
      name: 'Bob',
      email: 'bob@example.com',
      password,
      role: 'user',
    });

    adminToken = signToken({ userId: admin._id.toString(), email: admin.email, role: 'admin' });
    userToken = signToken({ userId: alice._id.toString(), email: alice.email, role: 'user' });
    userTwoToken = signToken({ userId: bob._id.toString(), email: bob.email, role: 'user' });

    sampleEvent = await Event.create({
      eventCode: 'CPN-2026-01',
      name: 'Grand Opera Night',
      venue: 'Royal Hall',
      category: 'concert',
      dateTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      ticketPrice: 100,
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

  it('allows admin to create/manage coupons, patron to validate, and applies discount end-to-end across simulated payment and booking', async () => {
    // 1. Admin creates a 20% promo code capped at $35 with perUserLimit=1
    const createRes = await request(app)
      .post('/api/coupons')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        code: 'OPERAVIP',
        description: '20% off Opera Night (max $35)',
        discountType: 'percentage',
        discountValue: 20,
        maxDiscountAmount: 35,
        minOrderAmount: 100,
        applicableCategories: ['concert'],
        usageLimit: 10,
        perUserLimit: 1,
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.code).toBe('OPERAVIP');

    // Standard users cannot create coupons
    await request(app)
      .post('/api/coupons')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ code: 'HACK50', discountType: 'percentage', discountValue: 50 })
      .expect(403);

    // 2. Active coupons endpoint lists OPERAVIP for patrons
    const activeRes = await request(app)
      .get('/api/coupons/active')
      .set('Authorization', `Bearer ${userToken}`);
    expect(activeRes.status).toBe(200);
    expect(activeRes.body.data).toHaveLength(1);

    // 3. Validate endpoint calculates 2 seats * $100 = $200, 20% = $40 capped at $35 -> $165
    const validateRes = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        code: 'operavip',
        eventId: sampleEvent._id,
        seatNumbers: ['A1', 'A2'],
      });
    expect(validateRes.status).toBe(200);
    expect(validateRes.body.data).toMatchObject({
      couponCode: 'OPERAVIP',
      subtotal: 200,
      discountAmount: 35,
      finalTotal: 165,
    });

    // 4. Simulate payment with couponCode -> charges discounted $165
    const payRes = await request(app)
      .post('/api/payments/simulate')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventId: sampleEvent._id,
        seatNumbers: ['A1', 'A2'],
        method: 'card',
        cardLast4: '4242',
        couponCode: 'OPERAVIP',
      });
    expect(payRes.status).toBe(201);
    expect(payRes.body.data.subtotalAmount).toBe(200);
    expect(payRes.body.data.discountAmount).toBe(35);
    expect(payRes.body.data.amount).toBe(165);
    expect(payRes.body.data.couponCode).toBe('OPERAVIP');

    // 5. Book tickets using paymentId + couponCode -> Booking persists discount snapshot & increments coupon usage
    const bookRes = await request(app)
      .post(`/api/events/${sampleEvent._id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        seatNumbers: ['A1', 'A2'],
        paymentId: payRes.body.data._id,
        couponCode: 'OPERAVIP',
      });
    expect(bookRes.status).toBe(201);
    expect(bookRes.body.data).toMatchObject({
      subtotalPrice: 200,
      discountAmount: 35,
      couponCode: 'OPERAVIP',
      totalPrice: 165,
    });

    // Alice cannot reuse OPERAVIP again (perUserLimit=1)
    const reuseRes = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        code: 'OPERAVIP',
        eventId: sampleEvent._id,
        tickets: 1,
      });
    expect(reuseRes.status).toBe(409);

    // Bob can still use OPERAVIP
    const bobValidate = await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({
        code: 'OPERAVIP',
        eventId: sampleEvent._id,
        tickets: 1,
      });
    expect(bobValidate.status).toBe(200);
    expect(bobValidate.body.data.finalTotal).toBe(80);

    // 6. Admin toggles coupon inactive -> further validations fail cleanly
    await request(app)
      .patch(`/api/coupons/${createRes.body.data._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false })
      .expect(200);

    await request(app)
      .post('/api/coupons/validate')
      .set('Authorization', `Bearer ${userTwoToken}`)
      .send({ code: 'OPERAVIP', eventId: sampleEvent._id, tickets: 1 })
      .expect(400);

    const savedBooking = await Booking.findById(bookRes.body.data._id);
    const savedPayment = await Payment.findById(payRes.body.data._id);
    expect(savedBooking.totalPrice).toBe(165);
    expect(savedPayment.amount).toBe(165);
  });
});
