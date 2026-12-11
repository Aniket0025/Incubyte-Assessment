const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { validateCreateEventBody, validateUpdateEventBody } = require('../validators/event.validator');
const { validateBookTicketsBody, validateAddSeatsBody } = require('../validators/booking.validator');
const { validateCreateReviewBody } = require('../validators/review.validator');
const { validateJoinWaitlistBody } = require('../validators/waitlist.validator');
const eventController = require('../controllers/event.controller');
const bookingController = require('../controllers/booking.controller');
const reviewController = require('../controllers/review.controller');
const waitlistController = require('../controllers/waitlist.controller');

const router = express.Router();

router.use(authenticate);

router.get('/search', eventController.searchEvents);
router.get('/', eventController.getEvents);

router.post(
  '/upload-banner',
  authorizeRoles('admin'),
  eventController.uploadEventBanner
);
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

router.get('/:id/seats', bookingController.getEventSeatMap);
router.post('/:id/book', validate(validateBookTicketsBody), bookingController.bookTickets);
router.post(
  '/:id/add-seats',
  authorizeRoles('admin'),
  validate(validateAddSeatsBody),
  bookingController.addSeats
);

router.get('/:id/reviews', reviewController.getEventReviews);
router.post('/:id/reviews', validate(validateCreateReviewBody), reviewController.createReview);

router.get('/:id/waitlist', authorizeRoles('admin'), waitlistController.getEventWaitlist);
router.post('/:id/waitlist', validate(validateJoinWaitlistBody), waitlistController.joinWaitlist);
router.delete('/:id/waitlist', waitlistController.leaveWaitlist);

module.exports = router;
