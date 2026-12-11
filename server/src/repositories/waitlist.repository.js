const WaitlistEntry = require('../models/WaitlistEntry');

const EVENT_SUMMARY_FIELDS =
  'eventCode name venue category dateTime ticketPrice seatsAvailable';

/**
 * Data access layer for event waitlist queues.
 */
class WaitlistRepository {
  async findByEventAndUser(eventId, userId) {
    return WaitlistEntry.findOne({ event: eventId, user: userId });
  }

  async create(entryData) {
    const created = await WaitlistEntry.create(entryData);
    return created.populate('event', EVENT_SUMMARY_FIELDS);
  }

  async reactivateEntry(entryId, ticketsRequested) {
    return WaitlistEntry.findByIdAndUpdate(
      entryId,
      {
        status: 'waiting',
        ticketsRequested,
        notifiedAt: null,
        createdAt: new Date(),
      },
      { returnDocument: 'after' }
    ).populate('event', EVENT_SUMMARY_FIELDS);
  }

  async countAheadInQueue(eventId, createdAt) {
    return WaitlistEntry.countDocuments({
      event: eventId,
      status: { $in: ['waiting', 'notified'] },
      createdAt: { $lt: createdAt },
    });
  }

  async findByUser(userId) {
    return WaitlistEntry.find({
      user: userId,
      status: { $in: ['waiting', 'notified'] },
    })
      .populate('event', EVENT_SUMMARY_FIELDS)
      .sort({ createdAt: 1 });
  }

  async findByEvent(eventId) {
    return WaitlistEntry.find({
      event: eventId,
      status: { $in: ['waiting', 'notified'] },
    })
      .populate('user', 'name email')
      .sort({ createdAt: 1 });
  }

  async findWaitingByEvent(eventId) {
    return WaitlistEntry.find({
      event: eventId,
      status: 'waiting',
    }).sort({ createdAt: 1 });
  }

  async markNotified(entryIds) {
    if (!entryIds || entryIds.length === 0) return { modifiedCount: 0 };
    return WaitlistEntry.updateMany(
      { _id: { $in: entryIds }, status: 'waiting' },
      { status: 'notified', notifiedAt: new Date() }
    );
  }

  async markCancelled(eventId, userId) {
    return WaitlistEntry.findOneAndUpdate(
      {
        event: eventId,
        user: userId,
        status: { $in: ['waiting', 'notified'] },
      },
      { status: 'cancelled' },
      { returnDocument: 'after' }
    );
  }

  async markFulfilled(userId, eventId) {
    return WaitlistEntry.findOneAndUpdate(
      {
        event: eventId,
        user: userId,
        status: { $in: ['waiting', 'notified'] },
      },
      { status: 'fulfilled' },
      { returnDocument: 'after' }
    );
  }

  async deleteByEvent(eventId) {
    await WaitlistEntry.deleteMany({ event: eventId });
  }
}

module.exports = WaitlistRepository;
