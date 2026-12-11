import { useCallback, useEffect, useState } from 'react';
import { Plus, Power, Tag, Trash2, AlertCircle } from 'lucide-react';
import { couponApi } from '../../api/couponApi';
import { extractErrorMessage } from '../../api/axiosClient';
import StatusBadge from '../common/StatusBadge';
import { EVENT_CATEGORIES, formatCurrency, formatShortDate } from '../../utils/formatters';

const INITIAL_FORM = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: '20',
  maxDiscountAmount: '',
  minOrderAmount: '',
  usageLimit: '',
  perUserLimit: '1',
  expiresAt: '',
  applicableCategories: [],
};

export default function AdminCouponSection({ onNotify }) {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const data = await couponApi.getAll();
      setCoupons(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load promo coupons'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    couponApi
      .getAll()
      .then((data) => {
        if (!cancelled) setCoupons(data);
      })
      .catch((err) => {
        if (!cancelled) setError(extractErrorMessage(err, 'Failed to load promo coupons'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleToggleCategory = (cat) => {
    setForm((prev) => ({
      ...prev,
      applicableCategories: prev.applicableCategories.includes(cat)
        ? prev.applicableCategories.filter((c) => c !== cat)
        : [...prev.applicableCategories, cat],
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const created = await couponApi.create({
        code: form.code.trim().toUpperCase(),
        description: form.description.trim(),
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : 0,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
        perUserLimit: form.perUserLimit ? Number(form.perUserLimit) : 1,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : null,
        applicableCategories: form.applicableCategories,
      });
      setCoupons((prev) => [created, ...prev]);
      setForm(INITIAL_FORM);
      onNotify?.({ type: 'success', message: `Promo coupon ${created.code} published.` });
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not create coupon'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (coupon) => {
    try {
      const updated = await couponApi.toggleStatus(coupon._id, !coupon.isActive);
      setCoupons((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
      onNotify?.({
        type: 'success',
        message: `${updated.code} is now ${updated.isActive ? 'active' : 'paused'}.`,
      });
    } catch (err) {
      onNotify?.({ type: 'error', message: extractErrorMessage(err, 'Failed to update coupon') });
    }
  };

  const handleDelete = async (coupon) => {
    try {
      await couponApi.remove(coupon._id);
      setCoupons((prev) => prev.filter((c) => c._id !== coupon._id));
      onNotify?.({ type: 'success', message: `Deleted coupon ${coupon.code}.` });
    } catch (err) {
      onNotify?.({ type: 'error', message: extractErrorMessage(err, 'Failed to delete coupon') });
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1.35fr]">
      {/* Create Coupon Form */}
      <form
        onSubmit={handleCreate}
        className="space-y-4 rounded-xl border border-[#E5DDD0] bg-white p-5"
      >
        <div className="flex items-center gap-2 border-b border-[#E5DDD0] pb-3">
          <Tag className="h-4 w-4 text-[#C84B31]" />
          <h2 className="font-display text-lg font-semibold text-[#181615]">
            Create Promo Coupon
          </h2>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-xs text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="cpn-code" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Promo Code
            </label>
            <input
              id="cpn-code"
              type="text"
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              placeholder="MARQUEE20"
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm uppercase text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cpn-type" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Discount Type
            </label>
            <select
              id="cpn-type"
              value={form.discountType}
              onChange={(e) => setForm({ ...form, discountType: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
            >
              <option value="percentage">Percentage (%)</option>
              <option value="fixed">Fixed Amount (&#8377;)</option>
            </select>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="cpn-value" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              {form.discountType === 'percentage' ? 'Discount (%)' : 'Discount (₹)'}
            </label>
            <input
              id="cpn-value"
              type="number"
              required
              min="0.01"
              max={form.discountType === 'percentage' ? '100' : undefined}
              step="0.01"
              value={form.discountValue}
              onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cpn-max" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Max Cap (&#8377;)
            </label>
            <input
              id="cpn-max"
              type="number"
              min="0"
              step="0.01"
              placeholder="Optional"
              value={form.maxDiscountAmount}
              onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cpn-min" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Min Order (&#8377;)
            </label>
            <input
              id="cpn-min"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={form.minOrderAmount}
              onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label htmlFor="cpn-desc" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Description
          </label>
          <input
            id="cpn-desc"
            type="text"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Holiday box office launch discount"
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="cpn-usage" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Total Uses
            </label>
            <input
              id="cpn-usage"
              type="number"
              min="1"
              placeholder="Unlimited"
              value={form.usageLimit}
              onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cpn-per-user" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Per Patron
            </label>
            <input
              id="cpn-per-user"
              type="number"
              min="1"
              value={form.perUserLimit}
              onChange={(e) => setForm({ ...form, perUserLimit: e.target.value })}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cpn-exp" className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
              Expires On
            </label>
            <input
              id="cpn-exp"
              type="date"
              value={form.expiresAt}
              onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-2.5 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Restrict Categories (empty = all)
          </span>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {EVENT_CATEGORIES.map((cat) => {
              const selected = form.applicableCategories.includes(cat);
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleToggleCategory(cat)}
                  className={`rounded-full border px-2.5 py-1 text-xs font-semibold capitalize transition-colors ${
                    selected
                      ? 'border-[#C84B31] bg-[#C84B31] text-white'
                      : 'border-[#D8CEBE] bg-[#FAF7F2] text-[#5C554E] hover:text-[#181615]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {submitting ? 'Publishing...' : 'Publish Promo Coupon'}
        </button>
      </form>

      {/* Active & Past Coupons Ledger */}
      <div className="space-y-3 rounded-xl border border-[#E5DDD0] bg-white p-5">
        <div className="flex items-center justify-between border-b border-[#E5DDD0] pb-3">
          <h2 className="font-display text-lg font-semibold text-[#181615]">
            Published Coupons ({coupons.length})
          </h2>
          <button
            type="button"
            onClick={loadCoupons}
            className="text-xs font-semibold text-[#C84B31] hover:underline"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="h-40 animate-pulse rounded-lg bg-[#FAF7F2]" />
        ) : coupons.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D8CEBE] px-4 py-10 text-center text-xs text-[#5C554E]">
            No coupons created yet. Create a promo code like MARQUEE20 on the left.
          </div>
        ) : (
          <div className="space-y-3">
            {coupons.map((coupon) => (
              <div
                key={coupon._id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]/60 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono rounded bg-[#181615] px-2 py-0.5 text-xs font-semibold text-[#FAF7F2]">
                      {coupon.code}
                    </span>
                    <StatusBadge tone={coupon.isActive ? 'pine' : 'stone'}>
                      {coupon.isActive ? 'Active' : 'Paused'}
                    </StatusBadge>
                    <span className="font-mono text-xs font-semibold text-[#C84B31] tabular-nums">
                      {coupon.discountType === 'percentage'
                        ? `${coupon.discountValue}% off`
                        : `${formatCurrency(coupon.discountValue)} off`}
                      {coupon.maxDiscountAmount ? ` (max ${formatCurrency(coupon.maxDiscountAmount)})` : ''}
                    </span>
                  </div>
                  {coupon.description && (
                    <p className="text-xs text-[#181615]">{coupon.description}</p>
                  )}
                  <p className="font-mono text-[11px] text-[#5C554E] tabular-nums">
                    Used {coupon.usedCount}
                    {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ' (unlimited)'}
                    {coupon.minOrderAmount > 0 ? ` · Min ${formatCurrency(coupon.minOrderAmount)}` : ''}
                    {coupon.expiresAt ? ` · Exp ${formatShortDate(coupon.expiresAt)}` : ''}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(coupon)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4]"
                  >
                    <Power className="h-3.5 w-3.5" />
                    {coupon.isActive ? 'Pause' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(coupon)}
                    aria-label={`Delete coupon ${coupon.code}`}
                    className="inline-flex items-center gap-1 rounded-md border border-[#9E2A2B]/30 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
