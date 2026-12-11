const Coupon = require('../models/Coupon');
const Booking = require('../models/Booking');

/**
 * Data access layer for Coupon persistence, analytics, and atomic redemption tracking.
 */
class CouponRepository {
  async create(data) {
    const created = await Coupon.create(data);
    return Coupon.findById(created._id).populate('applicableEvents', 'eventCode name category');
  }

  async findAll() {
    return Coupon.find()
      .populate('applicableEvents', 'eventCode name category')
      .sort({ createdAt: -1 })
      .lean();
  }

  async findActivePublic(now = new Date()) {
    return Coupon.find({
      isActive: true,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
    })
      .select(
        'code description discountType discountValue maxDiscountAmount minOrderAmount minTickets applicableCategories applicableEvents expiresAt usageLimit usedCount perUserLimit'
      )
      .populate('applicableEvents', 'eventCode name category')
      .sort({ createdAt: -1 })
      .lean();
  }

  async findByCode(code) {
    return Coupon.findOne({ code: String(code || '').trim().toUpperCase() });
  }

  async findById(id) {
    return Coupon.findById(id).populate('applicableEvents', 'eventCode name category');
  }

  async updateById(id, updates) {
    return Coupon.findByIdAndUpdate(id, updates, {
      returnDocument: 'after',
      runValidators: true,
    }).populate('applicableEvents', 'eventCode name category');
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
   * Release one global redemption slot when a coupon booking is cancelled or rolled back.
   * @param {string} couponCode
   * @returns {Promise<object|null>}
   */
  async decrementUsageByCode(couponCode) {
    const normalized = String(couponCode || '').trim().toUpperCase();
    if (!normalized) return null;
    return Coupon.findOneAndUpdate(
      { code: normalized, usedCount: { $gt: 0 } },
      { $inc: { usedCount: -1 } },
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

  /**
   * Batch count confirmed redemptions by a single user across multiple promo codes.
   * @param {string} userId
   * @param {string[]} codes
   * @returns {Promise<Record<string, number>>}
   */
  async getRedemptionCountsByUser(userId, codes) {
    if (!userId || !Array.isArray(codes) || codes.length === 0) return {};
    const rows = await Booking.aggregate([
      {
        $match: {
          user: Coupon.base.Types.ObjectId.isValid(userId)
            ? new Coupon.base.Types.ObjectId(userId)
            : userId,
          status: 'confirmed',
          couponCode: { $in: codes },
        },
      },
      {
        $group: {
          _id: '$couponCode',
          count: { $sum: 1 },
        },
      },
    ]);
    const map = {};
    for (const row of rows) {
      map[row._id] = row.count;
    }
    return map;
  }

  /**
   * Aggregate discount granted and net revenue driven per coupon code across confirmed bookings.
   * @returns {Promise<Record<string, { confirmedRedemptions: number, totalDiscountGranted: number, totalRevenueDriven: number }>>}
   */
  async getSavingsStatsByCoupon() {
    const rows = await Booking.aggregate([
      { $match: { status: 'confirmed', couponCode: { $ne: null } } },
      {
        $group: {
          _id: '$couponCode',
          confirmedRedemptions: { $sum: 1 },
          totalDiscountGranted: { $sum: { $ifNull: ['$discountAmount', 0] } },
          totalRevenueDriven: { $sum: '$totalPrice' },
        },
      },
    ]);
    const map = {};
    for (const row of rows) {
      map[row._id] = {
        confirmedRedemptions: row.confirmedRedemptions || 0,
        totalDiscountGranted: Math.round((row.totalDiscountGranted || 0) * 100) / 100,
        totalRevenueDriven: Math.round((row.totalRevenueDriven || 0) * 100) / 100,
      };
    }
    return map;
  }
}

module.exports = CouponRepository;
