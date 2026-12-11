const mongoose = require('mongoose');
const Review = require('../models/Review');

/**
 * Data access layer for Event Reviews and rating aggregation.
 */
class ReviewRepository {
  /**
   * @param {object} reviewData
   * @returns {Promise<object>}
   */
  async create(reviewData) {
    const created = await Review.create(reviewData);
    return created.populate('user', 'name role');
  }

  /**
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async findById(id) {
    return Review.findById(id).populate('user', 'name role');
  }

  /**
   * @param {string} eventId
   * @param {string} userId
   * @returns {Promise<object|null>}
   */
  async findByEventAndUser(eventId, userId) {
    return Review.findOne({ event: eventId, user: userId });
  }

  /**
   * @param {string} eventId
   * @returns {Promise<object[]>}
   */
  async findByEvent(eventId) {
    return Review.find({ event: eventId })
      .populate('user', 'name role')
      .sort({ createdAt: -1 });
  }

  /**
   * @param {string} id
   * @param {object} updates
   * @returns {Promise<object|null>}
   */
  async updateById(id, updates) {
    return Review.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    }).populate('user', 'name role');
  }

  /**
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async deleteById(id) {
    return Review.findByIdAndDelete(id);
  }

  /**
   * Remove all reviews belonging to a deleted event.
   * @param {string} eventId
   */
  async deleteByEvent(eventId) {
    await Review.deleteMany({ event: eventId });
  }

  /**
   * Calculate average rating, total review count, and 1..5 star distribution.
   * @param {string} eventId
   * @returns {Promise<{ averageRating: number, reviewCount: number, distribution: Record<number, number> }>}
   */
  async getRatingStats(eventId) {
    const objectId = new mongoose.Types.ObjectId(eventId);
    const rows = await Review.aggregate([
      { $match: { event: objectId } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]);

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let reviewCount = 0;
    let weightedSum = 0;

    for (const row of rows) {
      const star = Number(row._id);
      if (star >= 1 && star <= 5) {
        distribution[star] = row.count;
        reviewCount += row.count;
        weightedSum += star * row.count;
      }
    }

    const averageRating =
      reviewCount === 0 ? 0 : Math.round((weightedSum / reviewCount) * 10) / 10;

    return { averageRating, reviewCount, distribution };
  }
}

module.exports = ReviewRepository;
