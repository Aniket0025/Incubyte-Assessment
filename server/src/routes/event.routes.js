const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { validateCreateEventBody, validateUpdateEventBody } = require('../validators/event.validator');
const eventController = require('../controllers/event.controller');

const router = express.Router();

router.use(authenticate);

router.get('/search', eventController.searchEvents);
router.get('/', eventController.getEvents);

router.post(
  '/',
  authorizeRoles('admin'),
  validate(validateCreateEventBody),
  eventController.createEvent
);
router.put(
  '/:id',
  authorizeRoles('admin'),
  validate(validateUpdateEventBody),
  eventController.updateEvent
);
router.delete('/:id', authorizeRoles('admin'), eventController.deleteEvent);

module.exports = router;
