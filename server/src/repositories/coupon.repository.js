const Coupon = require('../models/Coupon');
const Booking = require('../models/Booking');

/**
 * Data access layer for Coupon persistence and atomic redemption tracking.
 */
class CouponRepository {
  async create(data) {
    return Coupon.create(data);
  }

  async findAll() {
    return Coupon.find().sort({ createdAt: -1 });
  }

  async findActivePublic(now = new Date()) {
    return Coupon.find({
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .select('code description discountType discountValue maxDiscountAmount minOrderAmount applicableCategories expiresAt usageLimit usedCount perUserLimit')
      .sort({ createdAt: -1 });
  }

  async findByCode(code) {
    return Coupon.findOne({ code: String(code || '').trim().toUpperCase() });
  }

  async findById(id) {
    return Coupon.findById(id);
  }

  async updateById(id, updates) {
    return Coupon.findByIdAndUpdate(id, updates, { returnDocument: 'after', runValidators: true });
  }

  async deleteById(id) {
    return Coupon.findByIdAndDelete(id);
  }

  /**
   * Atomically increment usedCount only while usageLimit (if set) has not been reached.
   * @param {string} couponId
   * @returns {Promise<object|null>}
   */
  async incrementUsageIfEligible(couponId) {
    return Coupon.findOneAndUpdate(
      {
        _id: couponId,
        isActive: true,
        $or: [{ usageLimit: null }, { $expr: { $lt: ['$usedCount', '$usageLimit'] } }],
      },
      { $inc: { usedCount: 1 } },
      { returnDocument: 'after' }
    );
  }

  /**
   * Count confirmed bookings made by a specific user with a given coupon code.
   * @param {string} userId
   * @param {string} couponCode
   * @returns {Promise<number>}
   */
  async countUserRedemptions(userId, couponCode) {
    return Booking.countDocuments({
      user: userId,
      couponCode: String(couponCode || '').trim().toUpperCase(),
      status: 'confirmed',
    });
  }
}

module.exports = CouponRepository;
