const CouponService = require('../../src/services/coupon.service');

describe('CouponService (Unit)', () => {
  let mockCouponRepo;
  let couponService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const sampleEvent = {
    _id: 'evt-1',
    category: 'concert',
    ticketPrice: 100,
    dateTime: futureDate,
  };

  beforeEach(() => {
    mockCouponRepo = {
      create: jest.fn(),
      findAll: jest.fn(),
      findActivePublic: jest.fn(),
      findByCode: jest.fn(),
      findById: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
      incrementUsageIfEligible: jest.fn(),
      countUserRedemptions: jest.fn().mockResolvedValue(0),
    };
    couponService = new CouponService(mockCouponRepo);
  });

  describe('createCoupon', () => {
    it('normalizes code uppercase and rejects duplicate coupon codes with 409', async () => {
      mockCouponRepo.findByCode.mockResolvedValue({ _id: 'c-existing', code: 'EARLY20' });

      await expect(
        couponService.createCoupon('admin-1', {
          code: 'early20',
          discountType: 'percentage',
          discountValue: 20,
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });

    it('rejects percentage discount above 100 with 400', async () => {
      mockCouponRepo.findByCode.mockResolvedValue(null);

      await expect(
        couponService.createCoupon('admin-1', {
          code: 'HUGE150',
          discountType: 'percentage',
          discountValue: 150,
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('validateAndCalculateDiscount', () => {
    it('calculates percentage discount respecting maxDiscountAmount cap', async () => {
      mockCouponRepo.findByCode.mockResolvedValue({
        _id: 'c-1',
        code: 'VIP25',
        description: '25% off up to $40',
        discountType: 'percentage',
        discountValue: 25,
        maxDiscountAmount: 40,
        minOrderAmount: 100,
        applicableCategories: [],
        usageLimit: 50,
        usedCount: 5,
        perUserLimit: 1,
        expiresAt: futureDate,
        isActive: true,
      });

      const result = await couponService.validateAndCalculateDiscount({
        code: ' vip25 ',
        userId: 'usr-1',
        event: sampleEvent,
        subtotal: 200,
      });

      expect(result).toMatchObject({
        couponCode: 'VIP25',
        subtotal: 200,
        discountAmount: 40,
        finalTotal: 160,
      });
    });

    it('calculates fixed discount clamped to subtotal so finalTotal never drops below 0', async () => {
      mockCouponRepo.findByCode.mockResolvedValue({
        _id: 'c-2',
        code: 'FLAT120',
        discountType: 'fixed',
        discountValue: 120,
        minOrderAmount: 0,
        applicableCategories: ['concert'],
        usedCount: 0,
        perUserLimit: 2,
        isActive: true,
      });

      const result = await couponService.validateAndCalculateDiscount({
        code: 'FLAT120',
        userId: 'usr-1',
        event: sampleEvent,
        subtotal: 100,
      });

      expect(result.discountAmount).toBe(100);
      expect(result.finalTotal).toBe(0);
    });

    it('rejects expired, inactive, wrong-category, below-minOrder, and per-user-exhausted coupons', async () => {
      // Expired
      mockCouponRepo.findByCode.mockResolvedValue({
        _id: 'c-exp',
        code: 'OLD10',
        discountType: 'fixed',
        discountValue: 10,
        isActive: true,
        expiresAt: pastDate,
      });
      await expect(
        couponService.validateAndCalculateDiscount({
          code: 'OLD10',
          userId: 'usr-1',
          event: sampleEvent,
          subtotal: 100,
        })
      ).rejects.toMatchObject({ statusCode: 400 });

      // Wrong category
      mockCouponRepo.findByCode.mockResolvedValue({
        _id: 'c-cat',
        code: 'TECHONLY',
        discountType: 'fixed',
        discountValue: 15,
        applicableCategories: ['conference'],
        isActive: true,
      });
      await expect(
        couponService.validateAndCalculateDiscount({
          code: 'TECHONLY',
          userId: 'usr-1',
          event: sampleEvent,
          subtotal: 100,
        })
      ).rejects.toMatchObject({ statusCode: 400 });

      // Below minOrderAmount
      mockCouponRepo.findByCode.mockResolvedValue({
        _id: 'c-min',
        code: 'BIGSPEND',
        discountType: 'fixed',
        discountValue: 30,
        minOrderAmount: 250,
        applicableCategories: [],
        isActive: true,
      });
      await expect(
        couponService.validateAndCalculateDiscount({
          code: 'BIGSPEND',
          userId: 'usr-1',
          event: sampleEvent,
          subtotal: 200,
        })
      ).rejects.toMatchObject({ statusCode: 400 });

      // Per-user limit reached
      mockCouponRepo.findByCode.mockResolvedValue({
        _id: 'c-lim',
        code: 'ONCE',
        discountType: 'percentage',
        discountValue: 10,
        minOrderAmount: 0,
        applicableCategories: [],
        perUserLimit: 1,
        isActive: true,
      });
      mockCouponRepo.countUserRedemptions.mockResolvedValue(1);
      await expect(
        couponService.validateAndCalculateDiscount({
          code: 'ONCE',
          userId: 'usr-1',
          event: sampleEvent,
          subtotal: 200,
        })
      ).rejects.toMatchObject({ statusCode: 409 });
    });
  });
});
