const asyncHandler = require('../utils/asyncHandler');
const EventRepository = require('../repositories/event.repository');
const UserRepository = require('../repositories/user.repository');
const ReviewRepository = require('../repositories/review.repository');
const WaitlistRepository = require('../repositories/waitlist.repository');
const NotificationRepository = require('../repositories/notification.repository');
const EventService = require('../services/event.service');
const { uploadBannerToCloudinary } = require('../utils/cloudinary.util');

const eventService = new EventService(
  new EventRepository(),
  new UserRepository(),
  new ReviewRepository(),
  new WaitlistRepository(),
  new NotificationRepository()
);

const createEvent = asyncHandler(async (req, res) => {
  const event = await eventService.createEvent(req.body, req.user.userId);
  res.status(201).json({ success: true, data: event });
});

const getEvents = asyncHandler(async (req, res) => {
  const includePast = req.query.includePast === 'true' && req.user?.role === 'admin';
  const events = await eventService.getUpcomingEvents({ includePast });
  res.status(200).json({ success: true, data: events });
});

const searchEvents = asyncHandler(async (req, res) => {
  const events = await eventService.searchEvents(req.query);
  res.status(200).json({ success: true, data: events });
});

const updateEvent = asyncHandler(async (req, res) => {
  const event = await eventService.updateEvent(req.params.id, req.body);
  res.status(200).json({ success: true, data: event });
});

const deleteEvent = asyncHandler(async (req, res) => {
  await eventService.deleteEvent(req.params.id);
  res.status(200).json({ success: true, message: 'Event deleted successfully' });
});

const uploadEventBanner = asyncHandler(async (req, res) => {
  const uploaded = await uploadBannerToCloudinary(req.body?.imageDataUrl);
  res.status(200).json({ success: true, data: uploaded });
});

module.exports = {
  createEvent,
  getEvents,
  searchEvents,
  updateEvent,
  deleteEvent,
  uploadEventBanner,
};
