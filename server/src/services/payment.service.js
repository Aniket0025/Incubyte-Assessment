const crypto = require('crypto');
const AppError = require('../utils/AppError');
const {
  assertSingleBookingLimit,
  assertUserEventTicketLimit,
} = require('../utils/bookingLimit.util');
const {
  normalizeSeatNumbers,
  assertSeatsWithinCapacity,
  resolveEventBookedSeats,
} = require('../utils/seatMap.util');

const SUPPORTED_METHODS = ['card', 'upi', 'netbanking', 'wallet'];

/**
 * Business logic for simulated box office payments and booking refunds.
 */
class PaymentService {
  /**
   * @param {import('../repositories/payment.repository')} paymentRepository
   * @param {import('../repositories/event.repository')} eventRepository
   * @param {import('../repositories/booking.repository')} [bookingRepository]
   * @param {import('./coupon.service')} [couponService]
   */
  constructor(paymentRepository, eventRepository, bookingRepository = null, couponService = null) {
    this.paymentRepository = paymentRepository;
    this.eventRepository = eventRepository;
    this.bookingRepository = bookingRepository;
    this.couponService = couponService;
  }

  generateTransactionId() {
    return `PAY-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  }

  buildMaskedDetails(payload) {
    const method = payload.method;
    if (method === 'card') {
      const digits = String(payload.cardLast4 || '4242').replace(/\D/g, '').slice(-4) || '4242';
      return `Card •••• ${digits}`;
    }
    if (method === 'upi') {
      const upi = String(payload.upiId || 'patron@upi').trim();
      return `UPI (${upi})`;
    }
    if (method === 'netbanking') {
      return `NetBanking (${String(payload.bankName || 'Partner Bank').trim()})`;
    }
    return `Wallet (${String(payload.walletProvider || 'MarqueePay').trim()})`;
  }

  resolveTicketCount(payload) {
    if (Array.isArray(payload.seatNumbers) && payload.seatNumbers.length > 0) {
      return payload.seatNumbers.length;
    }
    const tickets = payload.tickets;
    if (typeof tickets !== 'number' || !Number.isInteger(tickets) || tickets < 1) {
      throw new AppError('tickets must be a whole number of at least 1', 400);
    }
    return tickets;
  }

  /**
   * Simulate a payment transaction for an upcoming event before final booking confirmation.
   * Never trusts client-submitted prices; computes total server-side.
   * @param {string} userId
   * @param {object} payload
   */
  async simulatePayment(userId, payload) {
    const method = payload.method;
    if (!SUPPORTED_METHODS.includes(method)) {
      throw new AppError(`Unsupported payment method "${method}"`, 400);
    }

    let normalizedSeats = null;
    if (payload.seatNumbers !== undefined) {
      normalizedSeats = normalizeSeatNumbers(payload.seatNumbers);
      if (payload.tickets !== undefined && payload.tickets !== normalizedSeats.length) {
        throw new AppError('tickets count must match selected seatNumbers', 400);
      }
    }

    const ticketCount = normalizedSeats ? normalizedSeats.length : this.resolveTicketCount(payload);
    assertSingleBookingLimit(ticketCount);
    const event = await this.eventRepository.findById(payload.eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new AppError('Cannot process payment for an event that has already started', 400);
    }

    await assertUserEventTicketLimit(this.bookingRepository, userId, payload.eventId, ticketCount);

    if (event.seatsAvailable < ticketCount) {
      throw new AppError('Not enough seats available for this payment', 409);
    }

    if (normalizedSeats) {
      const bookedSeats = await resolveEventBookedSeats(event, this.bookingRepository);
      const bookedSet = new Set(bookedSeats);
      const totalCapacity = event.seatsAvailable + bookedSet.size;
      assertSeatsWithinCapacity(normalizedSeats, totalCapacity);

      const alreadyBooked = normalizedSeats.filter((seat) => bookedSet.has(seat));
      if (alreadyBooked.length > 0) {
        throw new AppError(
          `Seat(s) ${alreadyBooked.join(', ')} are already booked`,
          409
        );
      }
    }

    const subtotalAmount = Number((event.ticketPrice * ticketCount).toFixed(2));
    let discountAmount = 0;
    let appliedCouponCode = null;
    let amount = subtotalAmount;

    if (payload.couponCode && this.couponService) {
      const discount = await this.couponService.validateAndCalculateDiscount({
        code: payload.couponCode,
        userId,
        event,
        subtotal: subtotalAmount,
        ticketCount,
      });
      discountAmount = discount.discountAmount;
      appliedCouponCode = discount.couponCode;
      amount = discount.finalTotal;
    }

    const maskedDetails = this.buildMaskedDetails(payload);
    const transactionId = this.generateTransactionId();

    const shouldDecline =
      payload.simulateOutcome === 'decline' ||
      (method === 'card' && String(payload.cardLast4 || '').slice(-4) === '0002');

    if (shouldDecline) {
      const failureReason = 'Payment declined by issuing bank (simulated). No seats were charged.';
      await this.paymentRepository.create({
        user: userId,
        event: event._id,
        subtotalAmount,
        discountAmount,
        couponCode: appliedCouponCode,
        amount,
        currency: 'INR',
        method,
        maskedDetails,
        transactionId,
        status: 'failed',
        failureReason,
      });
      throw new AppError(failureReason, 402);
    }

    return this.paymentRepository.create({
      user: userId,
      event: event._id,
      subtotalAmount,
      discountAmount,
      couponCode: appliedCouponCode,
      amount,
      currency: 'INR',
      method,
      maskedDetails,
      transactionId,
      status: 'succeeded',
    });
  }

  /**
   * Verify a simulated payment belongs to the patron, matches event/amount, and is unused.
   * @param {string} paymentId
   * @param {{ userId: string, eventId: string, expectedAmount: number }} checks
   */
  async verifyPaymentForBooking(paymentId, { userId, eventId, expectedAmount }) {
    const payment = await this.paymentRepository.findById(paymentId);
    if (!payment) {
      throw new AppError('Payment record not found', 404);
    }

    const ownerId = payment.user._id ? payment.user._id.toString() : payment.user.toString();
    if (ownerId !== userId.toString()) {
      throw new AppError('Forbidden: payment does not belong to current user', 403);
    }

    if (payment.status !== 'succeeded') {
      throw new AppError(`Payment is not valid for booking (status: ${payment.status})`, 400);
    }

    if (payment.booking) {
      throw new AppError('This payment has already been applied to a booking', 409);
    }

    const paymentEventId = payment.event._id
      ? payment.event._id.toString()
      : payment.event.toString();
    if (paymentEventId !== eventId.toString()) {
      throw new AppError('Payment does not match the selected event', 400);
    }

    if (Math.abs(payment.amount - expectedAmount) > 0.01) {
      throw new AppError('Payment amount does not match booking total', 400);
    }

    return payment;
  }

  async linkBooking(paymentId, bookingId) {
    return this.paymentRepository.linkBooking(paymentId, bookingId);
  }

  async refundPayment(paymentId) {
    return this.paymentRepository.markRefunded(paymentId);
  }

  async getMyPayments(userId) {
    return this.paymentRepository.findByUser(userId);
  }
}

module.exports = PaymentService;
