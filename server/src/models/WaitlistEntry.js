const mongoose = require('mongoose');

const waitlistEntrySchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    ticketsRequested: {
      type: Number,
      required: true,
      default: 1,
      min: [1, 'At least 1 ticket must be requested'],
    },
    status: {
      type: String,
      enum: ['waiting', 'notified', 'fulfilled', 'cancelled'],
      default: 'waiting',
      required: true,
    },
    notifiedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

waitlistEntrySchema.index({ event: 1, user: 1 }, { unique: true });
waitlistEntrySchema.index({ event: 1, status: 1, createdAt: 1 });

module.exports = mongoose.model('WaitlistEntry', waitlistEntrySchema);
