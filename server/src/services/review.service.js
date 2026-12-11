const AppError = require('../utils/AppError');

/**
 * Business logic for event reviews and rating aggregation.
 */
class ReviewService {
  /**
   * @param {import('../repositories/review.repository')} reviewRepository
   * @param {import('../repositories/event.repository')} eventRepository
   */
  constructor(reviewRepository, eventRepository) {
    this.reviewRepository = reviewRepository;
    this.eventRepository = eventRepository;
  }

  assertValidRating(rating) {
    if (typeof rating !== 'number' || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new AppError('Rating must be a whole number between 1 and 5', 400);
    }
  }

  assertValidComment(comment) {
    if (typeof comment !== 'string' || comment.trim().length < 3) {
      throw new AppError('Review comment must be at least 3 characters', 400);
    }
    if (comment.trim().length > 1000) {
      throw new AppError('Review comment cannot exceed 1000 characters', 400);
    }
  }

  async syncEventStats(eventId) {
    const stats = await this.reviewRepository.getRatingStats(eventId);
    await this.eventRepository.updateRatingStats(eventId, {
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
    });
    return stats;
  }

  /**
   * Retrieve all reviews and rating breakdown for an event.
   * @param {string} eventId
   */
  async getEventReviews(eventId) {
    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const [reviews, stats] = await Promise.all([
      this.reviewRepository.findByEvent(eventId),
      this.reviewRepository.getRatingStats(eventId),
    ]);

    return {
      eventId,
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
      distribution: stats.distribution,
      reviews,
    };
  }

  /**
   * Create a new review for an event (max 1 review per user per event).
   * @param {string} userId
   * @param {string} eventId
   * @param {{ rating: number, title?: string, comment: string }} payload
   */
  async createReview(userId, eventId, payload) {
    this.assertValidRating(payload.rating);
    this.assertValidComment(payload.comment);

    const event = await this.eventRepository.findById(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    const existing = await this.reviewRepository.findByEventAndUser(eventId, userId);
    if (existing) {
      throw new AppError('You have already reviewed this event', 409);
    }

    const review = await this.reviewRepository.create({
      user: userId,
      event: eventId,
      rating: payload.rating,
      title: payload.title ? payload.title.trim() : undefined,
      comment: payload.comment.trim(),
    });

    const stats = await this.syncEventStats(eventId);

    return {
      review,
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
      distribution: stats.distribution,
    };
  }

  /**
   * Update a review authored by the current user.
   * @param {string} reviewId
   * @param {string} userId
   * @param {{ rating?: number, title?: string, comment?: string }} payload
   */
  async updateReview(reviewId, userId, payload) {
    const existing = await this.reviewRepository.findById(reviewId);
    if (!existing) {
      throw new AppError('Review not found', 404);
    }

    const authorId = existing.user._id ? existing.user._id.toString() : existing.user.toString();
    if (authorId !== userId.toString()) {
      throw new AppError('Forbidden: you can only edit your own review', 403);
    }

    const updates = {};
    if (payload.rating !== undefined) {
      this.assertValidRating(payload.rating);
      updates.rating = payload.rating;
    }
    if (payload.comment !== undefined) {
      this.assertValidComment(payload.comment);
      updates.comment = payload.comment.trim();
    }
    if (payload.title !== undefined) {
      updates.title = payload.title.trim();
    }

    const review = await this.reviewRepository.updateById(reviewId, updates);
    const eventId = existing.event._id ? existing.event._id.toString() : existing.event.toString();
    const stats = await this.syncEventStats(eventId);

    return {
      review,
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
      distribution: stats.distribution,
    };
  }

  /**
   * Delete a review (permitted for review author or Admin).
   * @param {string} reviewId
   * @param {{ userId: string, role: string }} actor
   */
  async deleteReview(reviewId, actor) {
    const existing = await this.reviewRepository.findById(reviewId);
    if (!existing) {
      throw new AppError('Review not found', 404);
    }

    const authorId = existing.user._id ? existing.user._id.toString() : existing.user.toString();
    if (authorId !== actor.userId.toString() && actor.role !== 'admin') {
      throw new AppError('Forbidden: you cannot delete this review', 403);
    }

    await this.reviewRepository.deleteById(reviewId);
    const eventId = existing.event._id ? existing.event._id.toString() : existing.event.toString();
    const stats = await this.syncEventStats(eventId);

    return {
      averageRating: stats.averageRating,
      reviewCount: stats.reviewCount,
      distribution: stats.distribution,
    };
  }
}

module.exports = ReviewService;
