const AppError = require('../utils/AppError');

/**
 * Business logic for sold-out event waitlists and seat-availability notifications.
 */
class WaitlistService {
  /**
   * @param {import('../repositories/waitlist.repository')} waitlistRepository
   * @param {import('../repositories/notification.repository')} notificationRepository
   * @param {import('../repositories/event.repository')} eventRepository
   */
  constructor(waitlistRepository, notificationRepository, eventRepository) {
    this.waitlistRepository = waitlistRepository;
    this.notificationRepository = notificationRepository;
    this.eventRepository = eventRepository;
  }

  assertPositiveInteger(value, fieldName) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
      throw new AppError(`${fieldName} must be a whole number of at least 1`, 400);
    }
  }

  /**
   * Join the waitlist for a sold-out upcoming event.
   * @param {string} userId
   * @param {string} eventId
   * @param {number} [ticketsRequested=1]
   */
  async joinWaitlist(userId, eventId, ticketsRequested = 1) {
    this.assertPositiveInteger(ticketsRequested, 'ticketsRequested');

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    if (new Date(event.dateTime) <= new Date()) {
      throw new AppError('Cannot join waitlist for an event that has already started', 400);
    }

    if (event.seatsAvailable > 0) {
      throw new AppError(
        'Seats are currently available — book directly instead of joining the waitlist',
        400
      );
    }

    const existing = await this.waitlistRepository.findByEventAndUser(eventId, userId);
    let entry;

    if (existing) {
      if (existing.status === 'waiting' || existing.status === 'notified') {
        throw new AppError('You are already on the waitlist for this event', 409);
      }
      entry = await this.waitlistRepository.reactivateEntry(existing._id, ticketsRequested);
    } else {
      entry = await this.waitlistRepository.create({
        user: userId,
        event: eventId,
        ticketsRequested,
        status: 'waiting',
      });
    }

    const ahead = await this.waitlistRepository.countAheadInQueue(eventId, entry.createdAt);
    return { entry, position: ahead + 1 };
  }

  /**
   * Leave an active waitlist for an event.
   * @param {string} userId
   * @param {string} eventId
   */
  async leaveWaitlist(userId, eventId) {
    const cancelled = await this.waitlistRepository.markCancelled(eventId, userId);
    if (!cancelled) {
      throw new AppError('You are not currently on the waitlist for this event', 404);
    }
    return cancelled;
  }

  /**
   * Retrieve all active waitlist entries for the logged-in user with FIFO queue positions.
   * @param {string} userId
   */
  async getMyWaitlist(userId) {
    const entries = await this.waitlistRepository.findByUser(userId);
    return Promise.all(
      entries.map(async (entry) => {
        const eventId = entry.event?._id ? entry.event._id.toString() : entry.event.toString();
        const ahead = await this.waitlistRepository.countAheadInQueue(eventId, entry.createdAt);
        const plain = typeof entry.toObject === 'function' ? entry.toObject() : entry;
        return { ...plain, position: ahead + 1 };
      })
    );
  }

  /**
   * Retrieve full waitlist queue for an event (Admin only).
   * @param {string} eventId
   */
  async getEventWaitlist(eventId) {
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }
    return this.waitlistRepository.findByEvent(eventId);
  }

  /**
   * Notify waiting patrons (FIFO) whose requested ticket count can now be accommodated.
   * Triggered automatically when Admin adds seats or when a booking is cancelled.
   * @param {object} event
   * @returns {Promise<number>} Number of newly notified patrons.
   */
  async notifyAvailableSeats(event) {
    if (!event || event.seatsAvailable <= 0 || new Date(event.dateTime) <= new Date()) {
      return 0;
    }

    const eventId = event._id.toString();
    const waitingEntries = await this.waitlistRepository.findWaitingByEvent(eventId);
    if (!waitingEntries || waitingEntries.length === 0) {
      return 0;
    }

    const eligible = waitingEntries.filter(
      (entry) => entry.ticketsRequested <= event.seatsAvailable
    );
    if (eligible.length === 0) {
      return 0;
    }

    const entryIds = eligible.map((entry) => entry._id);
    await this.waitlistRepository.markNotified(entryIds);

    const notifications = eligible.map((entry) => ({
      user: entry.user,
      event: eventId,
      type: 'waitlist_available',
      title: `Seats Available: ${event.name}`,
      message: `${event.seatsAvailable} seat${event.seatsAvailable === 1 ? '' : 's'} now open for ${event.name} (${event.eventCode}). Book now before they fill up!`,
      seatsAvailable: event.seatsAvailable,
      read: false,
    }));

    await this.notificationRepository.createMany(notifications);
    return eligible.length;
  }

  /**
   * Mark a user's active waitlist entry as fulfilled once they complete a booking.
   * @param {string} userId
   * @param {string} eventId
   */
  async markFulfilledIfWaitlisted(userId, eventId) {
    return this.waitlistRepository.markFulfilled(userId, eventId);
  }

  /**
   * Get notifications and unread count for the authenticated user.
   * @param {string} userId
   */
  async getMyNotifications(userId) {
    const [notifications, unreadCount] = await Promise.all([
      this.notificationRepository.findByUser(userId),
      this.notificationRepository.countUnread(userId),
    ]);
    return { unreadCount, notifications };
  }

  /**
   * Mark a single notification as read by its owner.
   * @param {string} notificationId
   * @param {string} userId
   */
  async markNotificationRead(notificationId, userId) {
    const notification = await this.notificationRepository.findById(notificationId);
    if (!notification) {
      throw new AppError('Notification not found', 404);
    }
    if (notification.user.toString() !== userId.toString()) {
      throw new AppError('Forbidden: you cannot update another user notification', 403);
    }
    return this.notificationRepository.markRead(notificationId);
  }

  /**
   * Mark all notifications as read for the authenticated user.
   * @param {string} userId
   */
  async markAllNotificationsRead(userId) {
    await this.notificationRepository.markAllRead(userId);
    return this.getMyNotifications(userId);
  }
}

module.exports = WaitlistService;
