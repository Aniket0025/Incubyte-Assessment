const AppError = require('../utils/AppError');

/**
 * Business logic for promo coupon creation, eligibility checks, discount calculation, and redemption.
 */
class CouponService {
  /**
   * @param {import('../repositories/coupon.repository')} couponRepository
   */
  constructor(couponRepository) {
    this.couponRepository = couponRepository;
  }

  /**
   * Normalize a coupon code string.
   * @param {unknown} code
   * @returns {string}
   */
  normalizeCode(code) {
    if (typeof code !== 'string' || !code.trim()) {
      throw new AppError('Coupon code is required', 400);
    }
    return code.trim().toUpperCase();
  }

  /**
   * Create a new promotional coupon (Admin).
   * @param {string} adminId
   * @param {object} payload
   */
  async createCoupon(adminId, payload) {
    const code = this.normalizeCode(payload.code);
    const existing = await this.couponRepository.findByCode(code);
    if (existing) {
      throw new AppError(`Coupon code "${code}" already exists`, 409);
    }

    const { discountType, discountValue } = payload;
    if (!['percentage', 'fixed'].includes(discountType)) {
      throw new AppError('discountType must be "percentage" or "fixed"', 400);
    }
    if (typeof discountValue !== 'number' || Number.isNaN(discountValue) || discountValue <= 0) {
      throw new AppError('discountValue must be greater than 0', 400);
    }
    if (discountType === 'percentage' && discountValue > 100) {
      throw new AppError('Percentage discount cannot exceed 100%', 400);
    }

    return this.couponRepository.create({
      code,
      description: String(payload.description || '').trim(),
      discountType,
      discountValue,
      maxDiscountAmount:
        payload.maxDiscountAmount !== undefined && payload.maxDiscountAmount !== null && payload.maxDiscountAmount !== ''
          ? Number(payload.maxDiscountAmount)
          : null,
      minOrderAmount: payload.minOrderAmount ? Number(payload.minOrderAmount) : 0,
      applicableCategories: Array.isArray(payload.applicableCategories)
        ? payload.applicableCategories.map((c) => String(c).trim().toLowerCase()).filter(Boolean)
        : [],
      usageLimit:
        payload.usageLimit !== undefined && payload.usageLimit !== null && payload.usageLimit !== ''
          ? Number(payload.usageLimit)
          : null,
      perUserLimit:
        payload.perUserLimit !== undefined && payload.perUserLimit !== null && payload.perUserLimit !== ''
          ? Number(payload.perUserLimit)
          : 1,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      isActive: payload.isActive !== undefined ? Boolean(payload.isActive) : true,
      createdBy: adminId,
    });
  }

  async listCoupons() {
    return this.couponRepository.findAll();
  }

  async listActivePublicCoupons() {
    const coupons = await this.couponRepository.findActivePublic(new Date());
    return coupons.filter((c) => c.usageLimit === null || c.usedCount < c.usageLimit);
  }

  async toggleCouponStatus(couponId, isActive) {
    const updated = await this.couponRepository.updateById(couponId, { isActive: Boolean(isActive) });
    if (!updated) {
      throw new AppError('Coupon not found', 404);
    }
    return updated;
  }

  async deleteCoupon(couponId) {
    const deleted = await this.couponRepository.deleteById(couponId);
    if (!deleted) {
      throw new AppError('Coupon not found', 404);
    }
    return deleted;
  }

  /**
   * Validate coupon eligibility for a patron + event + order subtotal and compute discount breakdown.
   * @param {{ code: string, userId?: string, event: object, subtotal: number }} params
   */
  async validateAndCalculateDiscount({ code, userId, event, subtotal }) {
    const normalizedCode = this.normalizeCode(code);
    const coupon = await this.couponRepository.findByCode(normalizedCode);

    if (!coupon) {
      throw new AppError(`Coupon "${normalizedCode}" is invalid`, 404);
    }
    if (!coupon.isActive) {
      throw new AppError(`Coupon "${normalizedCode}" is currently inactive`, 400);
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) <= new Date()) {
      throw new AppError(`Coupon "${normalizedCode}" has expired`, 400);
    }
    if (
      Array.isArray(coupon.applicableCategories) &&
      coupon.applicableCategories.length > 0 &&
      event?.category &&
      !coupon.applicableCategories.includes(event.category)
    ) {
      throw new AppError(
        `Coupon "${normalizedCode}" applies only to ${coupon.applicableCategories.join(', ')} events`,
        400
      );
    }
    if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
      throw new AppError(
        `Minimum order of ₹${coupon.minOrderAmount} required to apply "${normalizedCode}"`,
        400
      );
    }
    if (coupon.usageLimit !== null && coupon.usageLimit !== undefined && coupon.usedCount >= coupon.usageLimit) {
      throw new AppError(`Coupon "${normalizedCode}" has reached its redemption limit`, 409);
    }
    if (userId && coupon.perUserLimit) {
      const userCount = await this.couponRepository.countUserRedemptions(userId, normalizedCode);
      if (userCount >= coupon.perUserLimit) {
        throw new AppError(`You have already reached the redemption limit for "${normalizedCode}"`, 409);
      }
    }

    let rawDiscount =
      coupon.discountType === 'percentage'
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue;

    if (
      coupon.discountType === 'percentage' &&
      coupon.maxDiscountAmount !== null &&
      coupon.maxDiscountAmount !== undefined
    ) {
      rawDiscount = Math.min(rawDiscount, coupon.maxDiscountAmount);
    }

    const discountAmount = Number(Math.min(subtotal, Math.max(0, rawDiscount)).toFixed(2));
    const finalTotal = Number(Math.max(0, subtotal - discountAmount).toFixed(2));

    return {
      coupon,
      couponCode: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      description: coupon.description,
      subtotal: Number(subtotal.toFixed(2)),
      discountAmount,
      finalTotal,
    };
  }

  /**
   * Atomically claim one usage count when a booking is confirmed.
   * @param {string} couponId
   */
  async redeemCoupon(couponId) {
    const updated = await this.couponRepository.incrementUsageIfEligible(couponId);
    if (!updated) {
      throw new AppError('Coupon redemption limit reached or coupon is inactive', 409);
    }
    return updated;
  }
}

module.exports = CouponService;
