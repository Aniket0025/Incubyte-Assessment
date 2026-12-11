const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    tickets: {
      type: Number,
      required: true,
      min: [1, 'At least 1 ticket must be booked'],
    },
    seatNumbers: {
      type: [String],
      default: [],
    },
    subtotalPrice: {
      type: Number,
      min: [0, 'Subtotal cannot be negative'],
    },
    discountAmount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative'],
    },
    couponCode: {
      type: String,
      uppercase: true,
      trim: true,
      default: null,
    },
    totalPrice: {
      type: Number,
      required: true,
      min: [0, 'Total price cannot be negative'],
    },
    payment: {
      paymentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Payment',
      },
      transactionId: { type: String },
      method: { type: String },
      maskedDetails: { type: String },
      paymentStatus: {
        type: String,
        enum: ['paid', 'refunded'],
      },
      paidAt: { type: Date },
      refundedAt: { type: Date },
    },
    bookedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    status: {
      type: String,
      enum: ['confirmed', 'cancelled'],
      default: 'confirmed',
      required: true,
    },
    cancelledAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ user: 1, bookedAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
