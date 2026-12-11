const asyncHandler = require('../utils/asyncHandler');
const WaitlistRepository = require('../repositories/waitlist.repository');
const NotificationRepository = require('../repositories/notification.repository');
const EventRepository = require('../repositories/event.repository');
const WaitlistService = require('../services/waitlist.service');

const waitlistService = new WaitlistService(
  new WaitlistRepository(),
  new NotificationRepository(),
  new EventRepository()
);

const joinWaitlist = asyncHandler(async (req, res) => {
  const ticketsRequested = req.body?.ticketsRequested ?? 1;
  const data = await waitlistService.joinWaitlist(req.user.userId, req.params.id, ticketsRequested);
  res.status(201).json({ success: true, data });
});

const leaveWaitlist = asyncHandler(async (req, res) => {
  await waitlistService.leaveWaitlist(req.user.userId, req.params.id);
  res.status(200).json({ success: true, message: 'Removed from waitlist' });
});

const getMyWaitlist = asyncHandler(async (req, res) => {
  const data = await waitlistService.getMyWaitlist(req.user.userId);
  res.status(200).json({ success: true, data });
});

const getEventWaitlist = asyncHandler(async (req, res) => {
  const data = await waitlistService.getEventWaitlist(req.params.id);
  res.status(200).json({ success: true, data });
});

const getMyNotifications = asyncHandler(async (req, res) => {
  const data = await waitlistService.getMyNotifications(req.user.userId);
  res.status(200).json({ success: true, data });
});

const markNotificationRead = asyncHandler(async (req, res) => {
  const data = await waitlistService.markNotificationRead(req.params.id, req.user.userId);
  res.status(200).json({ success: true, data });
});

const markAllNotificationsRead = asyncHandler(async (req, res) => {
  const data = await waitlistService.markAllNotificationsRead(req.user.userId);
  res.status(200).json({ success: true, data });
});

module.exports = {
  joinWaitlist,
  leaveWaitlist,
  getMyWaitlist,
  getEventWaitlist,
  getMyNotifications,
  markNotificationRead,
  markAllNotificationsRead,
};
