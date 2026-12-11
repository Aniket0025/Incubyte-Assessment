const asyncHandler = require('../utils/asyncHandler');
const ReviewRepository = require('../repositories/review.repository');
const EventRepository = require('../repositories/event.repository');
const ReviewService = require('../services/review.service');

const reviewService = new ReviewService(new ReviewRepository(), new EventRepository());

const getEventReviews = asyncHandler(async (req, res) => {
  const data = await reviewService.getEventReviews(req.params.id);
  res.status(200).json({ success: true, data });
});

const createReview = asyncHandler(async (req, res) => {
  const data = await reviewService.createReview(req.user.userId, req.params.id, req.body);
  res.status(201).json({ success: true, data });
});

const updateReview = asyncHandler(async (req, res) => {
  const data = await reviewService.updateReview(req.params.reviewId, req.user.userId, req.body);
  res.status(200).json({ success: true, data });
});

const deleteReview = asyncHandler(async (req, res) => {
  const data = await reviewService.deleteReview(req.params.reviewId, {
    userId: req.user.userId,
    role: req.user.role,
  });
  res.status(200).json({ success: true, data });
});

module.exports = {
  getEventReviews,
  createReview,
  updateReview,
  deleteReview,
};
