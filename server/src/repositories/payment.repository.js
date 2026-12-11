const Payment = require('../models/Payment');

/**
 * Data access layer for simulated payment & refund transactions.
 */
class PaymentRepository {
  async create(paymentData) {
    return Payment.create(paymentData);
  }

  async findById(id) {
    return Payment.findById(id);
  }

  async findByUser(userId) {
    return Payment.find({ user: userId })
      .populate('event', 'eventCode name venue dateTime')
      .sort({ createdAt: -1 });
  }

  async linkBooking(paymentId, bookingId) {
    return Payment.findByIdAndUpdate(
      paymentId,
      { booking: bookingId },
      { returnDocument: 'after' }
    );
  }

  async markRefunded(paymentId) {
    return Payment.findOneAndUpdate(
      { _id: paymentId, status: 'succeeded' },
      { status: 'refunded', refundedAt: new Date() },
      { returnDocument: 'after' }
    );
  }
}

module.exports = PaymentRepository;
