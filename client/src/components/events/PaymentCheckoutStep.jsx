import { useEffect, useState } from 'react';
import {
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
  Lock,
  ArrowLeft,
  AlertCircle,
  Tag,
  CheckCircle2,
  X,
  Sparkles,
} from 'lucide-react';
import { couponApi } from '../../api/couponApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatCurrency } from '../../utils/formatters';
import { evaluateCouponOffer } from '../../utils/couponUtils';

const PAYMENT_METHODS = [
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'upi', label: 'UPI', icon: Smartphone },
  { id: 'netbanking', label: 'Bank', icon: Landmark },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
];

export default function PaymentCheckoutStep({
  event,
  ticketCount,
  selectedSeats = [],
  onBack,
  onPay,
  isProcessing,
  error,
}) {
  const [method, setMethod] = useState('card');
  const [cardHolder, setCardHolder] = useState('Box Office Patron');
  const [cardLast4, setCardLast4] = useState('4242');
  const [upiId, setUpiId] = useState('patron@okicici');
  const [bankName, setBankName] = useState('HDFC Bank');
  const [walletProvider, setWalletProvider] = useState('MarqueePay');
  const [simulateOutcome, setSimulateOutcome] = useState('success');

  const [couponInput, setCouponInput] = useState('');
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponApplying, setCouponApplying] = useState(false);
  const [couponError, setCouponError] = useState('');

  useEffect(() => {
    let cancelled = false;
    couponApi
      .getActive()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setActiveCoupons(list);
        }
      })
      .catch(() => {
        // Ignore if coupons list cannot be fetched (e.g. isolated component tests)
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const subtotalAmount = event.ticketPrice * ticketCount;
  const discountAmount = appliedCoupon?.discountAmount || 0;
  const totalAmount = Math.max(0, Number((subtotalAmount - discountAmount).toFixed(2)));

  const evaluatedOffers = activeCoupons
    .map((coupon) => ({
      coupon,
      ...evaluateCouponOffer(coupon, { event, ticketCount, subtotal: subtotalAmount }),
    }))
    .sort((a, b) => {
      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
      return b.estimatedSavings - a.estimatedSavings;
    });

  const bestOffer = evaluatedOffers.find((o) => o.eligible) || null;

  const handleApplyCoupon = async (codeToApply) => {
    const rawCode = (codeToApply ?? couponInput).trim().toUpperCase();
    if (!rawCode) {
      setCouponError('Enter a promo code first');
      return;
    }
    setCouponError('');
    setCouponApplying(true);
    try {
      const validated = await couponApi.validate({
        code: rawCode,
        eventId: event._id,
        ...(selectedSeats.length > 0 ? { seatNumbers: selectedSeats } : { tickets: ticketCount }),
      });
      setAppliedCoupon(validated);
      setCouponInput(validated.couponCode);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(extractErrorMessage(err, 'Coupon could not be applied'));
    } finally {
      setCouponApplying(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onPay({
      eventId: event._id,
      ...(selectedSeats.length > 0 ? { seatNumbers: selectedSeats } : { tickets: ticketCount }),
      method,
      cardHolder,
      cardLast4,
      upiId,
      bankName,
      walletProvider,
      simulateOutcome,
      ...(appliedCoupon?.couponCode ? { couponCode: appliedCoupon.couponCode } : {}),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2.5 text-sm text-[#9E2A2B]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Order Summary */}
      <div className="rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-[#181615]">{event.name}</p>
            <p className="font-mono mt-0.5 text-[11px] text-[#5C554E] tabular-nums">
              {ticketCount} {ticketCount === 1 ? 'seat' : 'seats'}
              {selectedSeats.length > 0 ? ` (${selectedSeats.join(', ')})` : ''}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
              Total Due
            </span>
            <div className="flex items-baseline justify-end gap-1.5">
              {discountAmount > 0 && (
                <span className="font-mono text-xs text-[#8C837A] line-through tabular-nums">
                  {formatCurrency(subtotalAmount)}
                </span>
              )}
              <span className="font-mono text-xl font-semibold text-[#181615] tabular-nums">
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>
        </div>
        {discountAmount > 0 && appliedCoupon && (
          <div className="mt-2 flex items-center justify-between border-t border-dashed border-[#D8CEBE] pt-2 text-[11px]">
            <span className="inline-flex items-center gap-1 font-semibold text-[#1E4D3B]">
              <Tag className="h-3 w-3" />
              Promo {appliedCoupon.couponCode} applied
            </span>
            <span className="font-mono font-semibold text-[#1E4D3B] tabular-nums">
              -{formatCurrency(discountAmount)} saved
            </span>
          </div>
        )}
      </div>

      {/* Promo Coupon Box */}
      <div className="rounded-lg border border-[#E5DDD0] bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="checkout-coupon"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
          >
            <Tag className="h-3.5 w-3.5 text-[#C84B31]" />
            Promo / Discount Coupon
          </label>
          {appliedCoupon && (
            <button
              type="button"
              onClick={handleRemoveCoupon}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#9E2A2B] hover:underline"
            >
              <X className="h-3 w-3" />
              Remove
            </button>
          )}
        </div>

        <div className="mt-2 flex gap-2">
          <input
            id="checkout-coupon"
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            placeholder="Enter promo code (e.g. MARQUEE20)"
            disabled={Boolean(appliedCoupon) || couponApplying}
            className="font-mono min-w-0 flex-1 rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-1.5 text-xs uppercase text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none disabled:opacity-65"
          />
          {appliedCoupon ? (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#1E4D3B]/30 bg-[#EFF7F3] px-3 py-1.5 text-xs font-semibold text-[#1E4D3B]">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Applied
            </span>
          ) : (
            <button
              type="button"
              onClick={() => handleApplyCoupon()}
              disabled={couponApplying || !couponInput.trim()}
              className="rounded-md bg-[#181615] px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B31] disabled:opacity-50"
            >
              {couponApplying ? 'Checking...' : 'Apply'}
            </button>
          )}
        </div>

        {couponError && (
          <p role="alert" className="mt-1.5 text-xs font-medium text-[#9E2A2B]">
            {couponError}
          </p>
        )}

        {evaluatedOffers.length > 0 && !appliedCoupon && (
          <div className="mt-3 space-y-2 border-t border-dashed border-[#E5DDD0] pt-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
                Box Office Promo Offers
              </span>
              {bestOffer && (
                <button
                  type="button"
                  disabled={couponApplying}
                  onClick={() => handleApplyCoupon(bestOffer.coupon.code)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#1E4D3B] px-2.5 py-0.5 text-[10px] font-semibold text-white transition-colors hover:bg-[#163A2C] disabled:opacity-50"
                >
                  <Sparkles className="h-2.5 w-2.5" />
                  Apply Best Deal (Save {formatCurrency(bestOffer.estimatedSavings)})
                </button>
              )}
            </div>

            <div className="space-y-1.5">
              {evaluatedOffers.slice(0, 4).map(({ coupon, eligible, reason, estimatedSavings, discountLabel }) => (
                <button
                  key={coupon._id || coupon.code}
                  type="button"
                  disabled={!eligible || couponApplying}
                  onClick={() => eligible && handleApplyCoupon(coupon.code)}
                  title={coupon.description || discountLabel}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left transition-colors ${
                    eligible
                      ? 'border-[#C84B31]/40 bg-[#FAF7F2] hover:border-[#C84B31] hover:bg-[#FFF5F2]'
                      : 'cursor-not-allowed border-[#E5DDD0] bg-[#FAF7F2]/60 opacity-70'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono rounded bg-[#181615] px-1.5 py-0.5 text-[10px] font-bold text-[#FAF7F2]">
                        {coupon.code}
                      </span>
                      <span className="text-[11px] font-medium text-[#5C554E]">
                        {eligible ? discountLabel : reason}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                      eligible
                        ? 'bg-[#EFF7F3] text-[#1E4D3B]'
                        : 'bg-[#F2EDE4] text-[#8C837A]'
                    }`}
                  >
                    {eligible ? `Save ₹${estimatedSavings}` : 'Locked'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Method Tabs */}
      <div>
        <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
          Select Simulated Method
        </span>
        <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {PAYMENT_METHODS.map((item) => {
            const Icon = item.icon;
            const active = method === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMethod(item.id)}
                className={`flex flex-col items-center gap-1 rounded-lg border py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#C84B31] bg-[#C84B31]/10 text-[#C84B31]'
                    : 'border-[#E5DDD0] bg-white text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Method Details */}
      {method === 'card' && (
        <div className="space-y-3 rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#181615]">Demo Card Details</span>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCardLast4('4242');
                  setSimulateOutcome('success');
                }}
                className="font-mono rounded border border-[#1E4D3B]/30 bg-[#F4FAF7] px-2 py-0.5 text-[10px] font-semibold text-[#1E4D3B]"
              >
                Visa •••• 4242
              </button>
              <button
                type="button"
                onClick={() => {
                  setCardLast4('0002');
                  setSimulateOutcome('decline');
                }}
                className="font-mono rounded border border-[#9E2A2B]/30 bg-[#FFF8F8] px-2 py-0.5 text-[10px] font-semibold text-[#9E2A2B]"
              >
                Decline •••• 0002
              </button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="pay-card-holder" className="block text-[11px] font-semibold text-[#5C554E]">
                Cardholder Name
              </label>
              <input
                id="pay-card-holder"
                type="text"
                required
                value={cardHolder}
                onChange={(e) => setCardHolder(e.target.value)}
                className="mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-1.5 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="pay-card-last4" className="block text-[11px] font-semibold text-[#5C554E]">
                Card Last 4 Digits
              </label>
              <input
                id="pay-card-last4"
                type="text"
                maxLength={4}
                pattern="\d{4}"
                required
                value={cardLast4}
                onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="font-mono mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-1.5 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {method === 'upi' && (
        <div className="rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <label htmlFor="pay-upi" className="block text-[11px] font-semibold text-[#5C554E]">
            UPI ID
          </label>
          <input
            id="pay-upi"
            type="text"
            required
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="name@okicici"
            className="font-mono mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          />
        </div>
      )}

      {method === 'netbanking' && (
        <div className="rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <label htmlFor="pay-bank" className="block text-[11px] font-semibold text-[#5C554E]">
            Select Partner Bank
          </label>
          <select
            id="pay-bank"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          >
            <option value="HDFC Bank">HDFC Bank</option>
            <option value="ICICI Bank">ICICI Bank</option>
            <option value="State Bank of India">State Bank of India</option>
            <option value="Axis Bank">Axis Bank</option>
          </select>
        </div>
      )}

      {method === 'wallet' && (
        <div className="rounded-lg border border-[#E5DDD0] bg-white p-3.5">
          <label htmlFor="pay-wallet" className="block text-[11px] font-semibold text-[#5C554E]">
            Wallet Provider
          </label>
          <select
            id="pay-wallet"
            value={walletProvider}
            onChange={(e) => setWalletProvider(e.target.value)}
            className="mt-1 w-full rounded-md border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          >
            <option value="MarqueePay">MarqueePay Balance</option>
            <option value="Apple Pay">Apple Pay</option>
            <option value="Google Pay">Google Pay</option>
          </select>
        </div>
      )}

      {/* Simulation Outcome Toggle */}
      <div className="flex items-center justify-between rounded-lg border border-dashed border-[#D8CEBE] bg-[#FAF7F2] px-3.5 py-2 text-xs">
        <span className="font-medium text-[#5C554E]">Gateway Simulation Mode:</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSimulateOutcome('success')}
            className={`rounded px-2 py-0.5 font-semibold ${
              simulateOutcome === 'success'
                ? 'bg-[#1E4D3B] text-white'
                : 'text-[#5C554E] hover:text-[#181615]'
            }`}
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => setSimulateOutcome('decline')}
            className={`rounded px-2 py-0.5 font-semibold ${
              simulateOutcome === 'decline'
                ? 'bg-[#9E2A2B] text-white'
                : 'text-[#5C554E] hover:text-[#181615]'
            }`}
          >
            Decline
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onBack}
          disabled={isProcessing}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] px-4 py-2 text-sm font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <button
          type="submit"
          disabled={isProcessing}
          className="inline-flex items-center gap-2 rounded-lg bg-[#C84B31] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:opacity-60"
        >
          <Lock className="h-3.5 w-3.5" />
          {isProcessing
            ? 'Processing Payment...'
            : `Pay ${formatCurrency(totalAmount)} & Confirm`}
        </button>
      </div>
    </form>
  );
}
