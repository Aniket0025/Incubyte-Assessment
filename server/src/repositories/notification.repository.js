const Notification = require('../models/Notification');

/**
 * Data access layer for patron seat-availability notifications.
 */
class NotificationRepository {
  async createMany(records) {
    if (!records || records.length === 0) return [];
    return Notification.insertMany(records);
  }

  async findByUser(userId) {
    return Notification.find({ user: userId })
      .populate('event', 'eventCode name venue dateTime ticketPrice seatsAvailable')
      .sort({ createdAt: -1 })
      .limit(50);
  }

  async countUnread(userId) {
    return Notification.countDocuments({ user: userId, read: false });
  }

  async findById(id) {
    return Notification.findById(id);
  }

  async markRead(id) {
    return Notification.findByIdAndUpdate(
      id,
      { read: true, readAt: new Date() },
      { returnDocument: 'after' }
    ).populate('event', 'eventCode name venue dateTime ticketPrice seatsAvailable');
  }

  async markAllRead(userId) {
    await Notification.updateMany(
      { user: userId, read: false },
      { read: true, readAt: new Date() }
    );
  }

  async deleteByEvent(eventId) {
    await Notification.deleteMany({ event: eventId });
  }
}

module.exports = NotificationRepository;
