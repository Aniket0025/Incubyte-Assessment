const AppError = require('../utils/AppError');

const toOptionalPositiveNumber = (val, fieldName) => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (Number.isNaN(num) || num < 0) {
    throw new AppError(`${fieldName} must be a non-negative number`, 400);
  }
  return num;
};

/**
 * Business logic for promo coupon creation, updates, eligibility checks, discount calculation, and redemption.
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
   * Validate and normalize coupon payload fields shared across create & update operations.
   * @param {object} payload
   * @returns {object}
   */
  normalizeCouponFields(payload) {
    const code = this.normalizeCode(payload.code);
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

    const minTickets =
      payload.minTickets !== undefined && payload.minTickets !== null && payload.minTickets !== ''
        ? Math.max(1, Math.floor(Number(payload.minTickets)))
        : 1;
    if (Number.isNaN(minTickets) || minTickets < 1) {
      throw new AppError('minTickets must be at least 1', 400);
    }

    const perUserLimit =
      payload.perUserLimit !== undefined && payload.perUserLimit !== null && payload.perUserLimit !== ''
        ? Math.max(1, Math.floor(Number(payload.perUserLimit)))
        : 1;

    const usageLimit =
      payload.usageLimit !== undefined && payload.usageLimit !== null && payload.usageLimit !== ''
        ? Math.floor(Number(payload.usageLimit))
        : null;
    if (usageLimit !== null && (Number.isNaN(usageLimit) || usageLimit < 1)) {
      throw new AppError('usageLimit must be at least 1 when set', 400);
    }

    return {
      code,
      description: String(payload.description || '').trim(),
      discountType,
      discountValue,
      maxDiscountAmount: toOptionalPositiveNumber(payload.maxDiscountAmount, 'maxDiscountAmount'),
      minOrderAmount: payload.minOrderAmount ? Number(payload.minOrderAmount) : 0,
      minTickets,
      applicableCategories: Array.isArray(payload.applicableCategories)
        ? payload.applicableCategories.map((c) => String(c).trim().toLowerCase()).filter(Boolean)
        : [],
      applicableEvents: Array.isArray(payload.applicableEvents)
        ? payload.applicableEvents.map((id) => String(id).trim()).filter(Boolean)
        : [],
      usageLimit,
      perUserLimit,
      expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      ...(payload.isActive !== undefined ? { isActive: Boolean(payload.isActive) } : {}),
    };
  }

  /**
   * Create a new promotional coupon (Admin).
   * @param {string} adminId
   * @param {object} payload
   */
  async createCoupon(adminId, payload) {
    const normalized = this.normalizeCouponFields(payload);
    const existing = await this.couponRepository.findByCode(normalized.code);
    if (existing) {
      throw new AppError(`Coupon code "${normalized.code}" already exists`, 409);
    }

    return this.couponRepository.create({
      ...normalized,
      isActive: normalized.isActive !== undefined ? normalized.isActive : true,
      createdBy: adminId,
    });
  }

  /**
   * Update an existing promo coupon (Admin).
   * @param {string} couponId
   * @param {object} payload
   */
  async updateCoupon(couponId, payload) {
    const existing = await this.couponRepository.findById(couponId);
    if (!existing) {
      throw new AppError('Coupon not found', 404);
    }

    const normalized = this.normalizeCouponFields({
      code: payload.code ?? existing.code,
      description: payload.description ?? existing.description,
      discountType: payload.discountType ?? existing.discountType,
      discountValue:
        payload.discountValue !== undefined ? Number(payload.discountValue) : existing.discountValue,
      maxDiscountAmount:
        payload.maxDiscountAmount !== undefined
          ? payload.maxDiscountAmount
          : existing.maxDiscountAmount,
      minOrderAmount:
        payload.minOrderAmount !== undefined ? payload.minOrderAmount : existing.minOrderAmount,
      minTickets: payload.minTickets !== undefined ? payload.minTickets : existing.minTickets,
      applicableCategories:
        payload.applicableCategories !== undefined
          ? payload.applicableCategories
          : existing.applicableCategories,
      applicableEvents:
        payload.applicableEvents !== undefined
          ? payload.applicableEvents
          : (existing.applicableEvents || []).map((ev) => (ev._id ? ev._id.toString() : ev.toString())),
      usageLimit: payload.usageLimit !== undefined ? payload.usageLimit : existing.usageLimit,
      perUserLimit:
        payload.perUserLimit !== undefined ? payload.perUserLimit : existing.perUserLimit,
      expiresAt: payload.expiresAt !== undefined ? payload.expiresAt : existing.expiresAt,
      isActive: payload.isActive !== undefined ? payload.isActive : existing.isActive,
    });

    if (normalized.code !== existing.code) {
      const codeCollision = await this.couponRepository.findByCode(normalized.code);
      if (codeCollision && codeCollision._id.toString() !== couponId.toString()) {
        throw new AppError(`Coupon code "${normalized.code}" already exists`, 409);
      }
    }

    const updated = await this.couponRepository.updateById(couponId, normalized);
    if (!updated) {
      throw new AppError('Coupon not found', 404);
    }
    return updated;
  }

  async listCoupons() {
    const coupons = await this.couponRepository.findAll();
    if (typeof this.couponRepository.getSavingsStatsByCoupon !== 'function') {
      return coupons;
    }

    const statsMap = await this.couponRepository.getSavingsStatsByCoupon();
    return coupons.map((coupon) => {
      const plain = typeof coupon.toObject === 'function' ? coupon.toObject() : { ...coupon };
      const stats = statsMap[plain.code] || {
        confirmedRedemptions: 0,
        totalDiscountGranted: 0,
        totalRevenueDriven: 0,
      };
      return { ...plain, ...stats };
    });
  }

  async listActivePublicCoupons(userId = null) {
    const coupons = await this.couponRepository.findActivePublic(new Date());
    const available = coupons.filter((c) => c.usageLimit === null || c.usedCount < c.usageLimit);

    let userCounts = {};
    if (
      userId &&
      available.length > 0 &&
      typeof this.couponRepository.getRedemptionCountsByUser === 'function'
    ) {
      userCounts = await this.couponRepository.getRedemptionCountsByUser(
        userId,
        available.map((c) => c.code)
      );
    }

    return available.map((coupon) => {
      const plain = typeof coupon.toObject === 'function' ? coupon.toObject() : { ...coupon };
      const usedByUser = userCounts[plain.code] || 0;
      const perLimit = plain.perUserLimit || null;
      const remainingForUser = perLimit ? Math.max(0, perLimit - usedByUser) : null;
      return {
        ...plain,
        userUsedCount: usedByUser,
        remainingForUser,
        exhaustedByUser: perLimit ? usedByUser >= perLimit : false,
      };
    });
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
   * @param {{ code: string, userId?: string, event: object, subtotal: number, ticketCount?: number }} params
   */
  async validateAndCalculateDiscount({ code, userId, event, subtotal, ticketCount = 1 }) {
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

    const targetedEventIds = Array.isArray(coupon.applicableEvents)
      ? coupon.applicableEvents.map((ev) => (ev?._id ? ev._id.toString() : ev.toString()))
      : [];
    const currentEventId = event?._id ? event._id.toString() : '';

    if (targetedEventIds.length > 0 && currentEventId && !targetedEventIds.includes(currentEventId)) {
      throw new AppError(`Coupon "${normalizedCode}" is not valid for this specific event`, 400);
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

    if (coupon.minTickets && ticketCount < coupon.minTickets) {
      throw new AppError(
        `Select at least ${coupon.minTickets} tickets to apply "${normalizedCode}"`,
        400
      );
    }

    if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
      throw new AppError(
        `Minimum order of ₹${coupon.minOrderAmount} required to apply "${normalizedCode}"`,
        400
      );
    }
    if (
      coupon.usageLimit !== null &&
      coupon.usageLimit !== undefined &&
      coupon.usedCount >= coupon.usageLimit
    ) {
      throw new AppError(`Coupon "${normalizedCode}" has reached its redemption limit`, 409);
    }
    if (userId && coupon.perUserLimit) {
      const userCount = await this.couponRepository.countUserRedemptions(userId, normalizedCode);
      if (userCount >= coupon.perUserLimit) {
        throw new AppError(
          `You have already reached the redemption limit for "${normalizedCode}"`,
          409
        );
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

  /**
   * Safely release one usage count if a booking is cancelled or creation rolls back.
   * @param {string} couponCode
   */
  async releaseCouponUsage(couponCode) {
    if (!couponCode || typeof this.couponRepository.decrementUsageByCode !== 'function') {
      return null;
    }
    return this.couponRepository.decrementUsageByCode(couponCode);
  }
}

module.exports = CouponService;
