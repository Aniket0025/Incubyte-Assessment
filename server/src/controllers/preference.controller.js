const asyncHandler = require('../utils/asyncHandler');
const UserRepository = require('../repositories/user.repository');
const EventRepository = require('../repositories/event.repository');
const PreferenceService = require('../services/preference.service');

const preferenceService = new PreferenceService(new UserRepository(), new EventRepository());

const getPreferences = asyncHandler(async (req, res) => {
  const data = await preferenceService.getPreferences(req.user.userId);
  res.status(200).json({ success: true, data });
});

const addEventToList = asyncHandler(async (req, res) => {
  const data = await preferenceService.addEvent(
    req.user.userId,
    req.params.type,
    req.params.eventId
  );
  res.status(200).json({ success: true, data });
});

const removeEventFromList = asyncHandler(async (req, res) => {
  const data = await preferenceService.removeEvent(
    req.user.userId,
    req.params.type,
    req.params.eventId
  );
  res.status(200).json({ success: true, data });
});

module.exports = {
  getPreferences,
  addEventToList,
  removeEventFromList,
};
