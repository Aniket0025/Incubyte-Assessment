const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { validateUpdateReviewBody } = require('../validators/review.validator');
const reviewController = require('../controllers/review.controller');

const router = express.Router();

router.use(authenticate);

router.put('/:reviewId', validate(validateUpdateReviewBody), reviewController.updateReview);
router.delete('/:reviewId', reviewController.deleteReview);

module.exports = router;
