import { formatCurrency } from './formatters';

/**
 * Evaluate a promo coupon against the current event, ticket count, and subtotal,
 * returning exact eligibility status, human-readable reason, and estimated savings in INR.
 */
export const evaluateCouponOffer = (coupon, { event = null, ticketCount = 1, subtotal = 0 } = {}) => {
  if (!coupon) {
    return { eligible: false, reason: 'Unavailable', estimatedSavings: 0, discountLabel: '' };
  }

  const discountLabel =
    coupon.discountType === 'percentage'
      ? `${coupon.discountValue}% off${coupon.maxDiscountAmount ? ` (up to ${formatCurrency(coupon.maxDiscountAmount)})` : ''}`
      : `${formatCurrency(coupon.discountValue)} off`;

  const rawDiscount =
    coupon.discountType === 'percentage'
      ? (subtotal * Number(coupon.discountValue || 0)) / 100
      : Number(coupon.discountValue || 0);

  const cappedDiscount =
    coupon.discountType === 'percentage' &&
    coupon.maxDiscountAmount !== null &&
    coupon.maxDiscountAmount !== undefined
      ? Math.min(rawDiscount, Number(coupon.maxDiscountAmount))
      : rawDiscount;

  const estimatedSavings = Number(Math.min(subtotal, Math.max(0, cappedDiscount)).toFixed(2));

  if (coupon.exhaustedByUser) {
    return { eligible: false, reason: 'Already redeemed by you', estimatedSavings, discountLabel };
  }

  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    return { eligible: false, reason: 'Redemption limit reached', estimatedSavings, discountLabel };
  }

  const targetEventIds = Array.isArray(coupon.applicableEvents)
    ? coupon.applicableEvents.map((ev) => (ev?._id ? ev._id.toString() : String(ev)))
    : [];
  if (targetEventIds.length > 0 && event?._id && !targetEventIds.includes(event._id.toString())) {
    return { eligible: false, reason: 'Specific shows only', estimatedSavings, discountLabel };
  }

  if (
    Array.isArray(coupon.applicableCategories) &&
    coupon.applicableCategories.length > 0 &&
    event?.category &&
    !coupon.applicableCategories.includes(event.category)
  ) {
    return {
      eligible: false,
      reason: `${coupon.applicableCategories.join(', ')} only`,
      estimatedSavings,
      discountLabel,
    };
  }

  if (coupon.minTickets && ticketCount < coupon.minTickets) {
    return {
      eligible: false,
      reason: `Select ${coupon.minTickets}+ seats`,
      estimatedSavings,
      discountLabel,
    };
  }

  if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
    const gap = Math.max(0, Number((coupon.minOrderAmount - subtotal).toFixed(2)));
    return {
      eligible: false,
      reason: `Add ${formatCurrency(gap)} more`,
      estimatedSavings,
      discountLabel,
    };
  }

  return {
    eligible: estimatedSavings > 0,
    reason: '',
    estimatedSavings,
    discountLabel,
  };
};
