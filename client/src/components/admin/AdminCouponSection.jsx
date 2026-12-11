import { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Power,
  Tag,
  Trash2,
  AlertCircle,
  Pencil,
  Copy,
  Check,
  Search,
  Sparkles,
  IndianRupee,
  TicketPercent,
  X,
} from 'lucide-react';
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
  minTickets: '1',
  usageLimit: '',
  perUserLimit: '1',
  expiresAt: '',
  applicableCategories: [],
  applicableEvents: [],
};

const QUICK_PRESETS = [
  {
    label: '20% Launch Offer',
    values: {
      code: 'MARQUEE20',
      description: 'Box office launch offer — 20% off up to ₹500',
      discountType: 'percentage',
      discountValue: '20',
      maxDiscountAmount: '500',
      minOrderAmount: '500',
      minTickets: '1',
      usageLimit: '100',
      perUserLimit: '1',
    },
  },
  {
    label: 'Flat ₹250 Off',
    values: {
      code: 'STAGE250',
      description: 'Flat ₹250 instant savings on orders above ₹1,500',
      discountType: 'fixed',
      discountValue: '250',
      maxDiscountAmount: '',
      minOrderAmount: '1500',
      minTickets: '1',
      usageLimit: '50',
      perUserLimit: '1',
    },
  },
  {
    label: 'Group 2+ Seats 15%',
    values: {
      code: 'DUO15',
      description: 'Book 2 or more seats together & enjoy 15% off',
      discountType: 'percentage',
      discountValue: '15',
      maxDiscountAmount: '750',
      minOrderAmount: '',
      minTickets: '2',
      usageLimit: '',
      perUserLimit: '2',
    },
  },
];

const getCouponStatus = (coupon) => {
  if (!coupon.isActive) return { key: 'paused', label: 'Paused', tone: 'stone' };
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= new Date()) {
    return { key: 'expired', label: 'Expired', tone: 'crimson' };
  }
  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    return { key: 'exhausted', label: 'Limit Reached', tone: 'amber' };
  }
  return { key: 'active', label: 'Active', tone: 'pine' };
};

export default function AdminCouponSection({ events = [], onNotify }) {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'paused' | 'ended'
  const [copiedCode, setCopiedCode] = useState('');
  const [showPickerOpen, setShowPickerOpen] = useState(false);
  const [eventFilter, setEventFilter] = useState('');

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

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setShowPickerOpen(false);
    setEventFilter('');
    setError('');
  };

  const handleToggleCategory = (cat) => {
    setForm((prev) => ({
      ...prev,
      applicableCategories: prev.applicableCategories.includes(cat)
        ? prev.applicableCategories.filter((c) => c !== cat)
        : [...prev.applicableCategories, cat],
    }));
  };

  const handleToggleEvent = (eventId) => {
    setForm((prev) => ({
      ...prev,
      applicableEvents: prev.applicableEvents.includes(eventId)
        ? prev.applicableEvents.filter((id) => id !== eventId)
        : [...prev.applicableEvents, eventId],
    }));
  };

  const handleStartEdit = (coupon) => {
    setError('');
    setEditingId(coupon._id);
    const eventIds = Array.isArray(coupon.applicableEvents)
      ? coupon.applicableEvents.map((ev) => (ev?._id ? ev._id : String(ev)))
      : [];
    setShowPickerOpen(eventIds.length > 0);
    setEventFilter('');
    setForm({
      code: coupon.code || '',
      description: coupon.description || '',
      discountType: coupon.discountType || 'percentage',
      discountValue: String(coupon.discountValue ?? ''),
      maxDiscountAmount:
        coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount !== undefined
          ? String(coupon.maxDiscountAmount)
          : '',
      minOrderAmount: coupon.minOrderAmount ? String(coupon.minOrderAmount) : '',
      minTickets: String(coupon.minTickets || 1),
      usageLimit:
        coupon.usageLimit !== null && coupon.usageLimit !== undefined
          ? String(coupon.usageLimit)
          : '',
      perUserLimit: String(coupon.perUserLimit || 1),
      expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 10) : '',
      applicableCategories: Array.isArray(coupon.applicableCategories)
        ? coupon.applicableCategories
        : [],
      applicableEvents: eventIds,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    const payload = {
      code: form.code.trim().toUpperCase(),
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
      minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : 0,
      minTickets: form.minTickets ? Math.max(1, Number(form.minTickets)) : 1,
      usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      perUserLimit: form.perUserLimit ? Math.max(1, Number(form.perUserLimit)) : 1,
      expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null,
      applicableCategories: form.applicableCategories,
      applicableEvents: form.applicableEvents,
    };

    try {
      if (editingId) {
        const updated = await couponApi.update(editingId, payload);
        setCoupons((prev) =>
          prev.map((c) => (c._id === updated._id ? { ...c, ...updated } : c))
        );
        resetForm();
        onNotify?.({ type: 'success', message: `Updated coupon ${updated.code}.` });
      } else {
        const created = await couponApi.create(payload);
        setCoupons((prev) => [created, ...prev]);
        resetForm();
        onNotify?.({ type: 'success', message: `Promo coupon ${created.code} published.` });
      }
    } catch (err) {
      setError(
        extractErrorMessage(err, editingId ? 'Could not update coupon' : 'Could not create coupon')
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (coupon) => {
    try {
      const updated = await couponApi.toggleStatus(coupon._id, !coupon.isActive);
      setCoupons((prev) =>
        prev.map((c) => (c._id === updated._id ? { ...c, ...updated } : c))
      );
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
      if (editingId === coupon._id) resetForm();
      setCoupons((prev) => prev.filter((c) => c._id !== coupon._id));
      onNotify?.({ type: 'success', message: `Deleted coupon ${coupon.code}.` });
    } catch (err) {
      onNotify?.({ type: 'error', message: extractErrorMessage(err, 'Failed to delete coupon') });
    }
  };

  const handleCopyCode = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((curr) => (curr === code ? '' : curr)), 1600);
  };

  const totalRedemptions = coupons.reduce(
    (sum, c) => sum + Number(c.confirmedRedemptions ?? c.usedCount ?? 0),
    0
  );
  const totalDiscountGranted = coupons.reduce(
    (sum, c) => sum + Number(c.totalDiscountGranted || 0),
    0
  );
  const totalRevenueDriven = coupons.reduce(
    (sum, c) => sum + Number(c.totalRevenueDriven || 0),
    0
  );
  const activeCount = coupons.filter((c) => getCouponStatus(c).key === 'active').length;

  const filteredCoupons = coupons.filter((c) => {
    const status = getCouponStatus(c).key;
    if (statusFilter === 'active' && status !== 'active') return false;
    if (statusFilter === 'paused' && status !== 'paused') return false;
    if (statusFilter === 'ended' && !['expired', 'exhausted'].includes(status)) return false;

    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return `${c.code} ${c.description || ''}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      {/* Coupon Studio KPI Summary */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Active Offers</span>
            <Tag className="h-4 w-4 text-[#1E4D3B]" />
          </div>
          <p className="font-mono mt-2 text-2xl font-bold text-[#181615] tabular-nums">
            {activeCount}{' '}
            <span className="text-sm font-normal text-[#8C837A]">/ {coupons.length}</span>
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Total Redemptions</span>
            <TicketPercent className="h-4 w-4 text-[#C84B31]" />
          </div>
          <p className="font-mono mt-2 text-2xl font-bold text-[#181615] tabular-nums">
            {totalRedemptions}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Discounts Granted</span>
            <IndianRupee className="h-4 w-4 text-[#B87314]" />
          </div>
          <p className="font-mono mt-2 text-2xl font-bold text-[#965B0A] tabular-nums">
            {formatCurrency(totalDiscountGranted)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Promo Revenue Driven</span>
            <Sparkles className="h-4 w-4 text-[#1E4D3B]" />
          </div>
          <p className="font-mono mt-2 text-2xl font-bold text-[#1E4D3B] tabular-nums">
            {formatCurrency(totalRevenueDriven)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.05fr_1.35fr]">
        {/* Create / Edit Coupon Form */}
        <form
          onSubmit={handleSubmit}
          className="min-w-0 space-y-4 rounded-xl border border-[#E5DDD0] bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DDD0] pb-3">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#C84B31]" />
              <h2 className="font-display text-lg font-semibold text-[#181615]">
                {editingId ? 'Edit Promo Coupon' : 'Create Promo Coupon'}
              </h2>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] px-2.5 py-1 text-xs font-semibold text-[#5C554E] hover:text-[#181615]"
              >
                <X className="h-3.5 w-3.5" />
                Cancel Edit
              </button>
            )}
          </div>

          {/* 1-Click Quick Templates (Create mode) */}
          {!editingId && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
                Presets:
              </span>
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      ...preset.values,
                    }))
                  }
                  className="rounded-full border border-[#D8CEBE] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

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
              <label
                htmlFor="cpn-code"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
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
              <label
                htmlFor="cpn-type"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="cpn-value"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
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
              <label
                htmlFor="cpn-max"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
                Max Cap (&#8377;)
              </label>
              <input
                id="cpn-max"
                type="number"
                min="0"
                step="0.01"
                disabled={form.discountType === 'fixed'}
                placeholder={form.discountType === 'fixed' ? 'N/A' : 'Optional'}
                value={form.discountType === 'fixed' ? '' : form.maxDiscountAmount}
                onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <label
                htmlFor="cpn-min"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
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

            <div>
              <label
                htmlFor="cpn-min-tickets"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
                Min Seats
              </label>
              <input
                id="cpn-min-tickets"
                type="number"
                min="1"
                value={form.minTickets}
                onChange={(e) => setForm({ ...form, minTickets: e.target.value })}
                className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="cpn-desc"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
            >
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
              <label
                htmlFor="cpn-usage"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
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
              <label
                htmlFor="cpn-per-user"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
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
              <label
                htmlFor="cpn-exp"
                className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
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

          {events.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
                  Target Shows
                </span>
                {form.applicableEvents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({ ...prev, applicableEvents: [] }));
                      setShowPickerOpen(false);
                    }}
                    className="font-mono text-[10px] font-semibold text-[#C84B31] hover:underline"
                  >
                    Clear ({form.applicableEvents.length})
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowPickerOpen(false);
                    setForm((prev) => ({ ...prev, applicableEvents: [] }));
                  }}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    !showPickerOpen && form.applicableEvents.length === 0
                      ? 'bg-[#181615] text-[#FAF7F2]'
                      : 'text-[#5C554E] hover:text-[#181615]'
                  }`}
                >
                  All Shows
                </button>
                <button
                  type="button"
                  onClick={() => setShowPickerOpen(true)}
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    showPickerOpen || form.applicableEvents.length > 0
                      ? 'bg-[#C84B31] text-white'
                      : 'text-[#5C554E] hover:text-[#181615]'
                  }`}
                >
                  {form.applicableEvents.length > 0
                    ? `Specific Shows (${form.applicableEvents.length})`
                    : 'Specific Shows Only'}
                </button>
              </div>

              {(showPickerOpen || form.applicableEvents.length > 0) && (
                <div className="overflow-hidden rounded-xl border border-[#D8CEBE] bg-[#FAF7F2]/70">
                  {events.length > 3 && (
                    <div className="border-b border-[#E5DDD0] bg-white p-2">
                      <div className="relative">
                        <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#8C837A]" />
                        <input
                          type="text"
                          value={eventFilter}
                          onChange={(e) => setEventFilter(e.target.value)}
                          placeholder="Filter shows by name or code..."
                          className="w-full rounded-md border border-[#E5DDD0] bg-[#FAF7F2]/60 py-1.5 pr-3 pl-8 text-xs text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none"
                        />
                      </div>
                    </div>
                  )}

                  <div className="max-h-52 space-y-1.5 overflow-y-auto p-2">
                    {events
                      .filter((ev) => {
                        const q = eventFilter.trim().toLowerCase();
                        if (!q) return true;
                        return `${ev.eventCode} ${ev.name}`.toLowerCase().includes(q);
                      })
                      .map((ev) => {
                        const checked = form.applicableEvents.includes(ev._id);
                        return (
                          <button
                            key={ev._id}
                            type="button"
                            onClick={() => handleToggleEvent(ev._id)}
                            className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left transition-colors ${
                              checked
                                ? 'border-[#C84B31] bg-[#FFF5F2] text-[#181615]'
                                : 'border-[#E5DDD0] bg-white text-[#5C554E] hover:border-[#C84B31]/50 hover:text-[#181615]'
                            }`}
                          >
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                checked
                                  ? 'border-[#C84B31] bg-[#C84B31] text-white'
                                  : 'border-[#D8CEBE] bg-[#FAF7F2]'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>

                            <span className="font-mono shrink-0 whitespace-nowrap rounded bg-[#F2EDE4] px-2 py-0.5 text-[10px] font-bold text-[#C84B31]">
                              {ev.eventCode}
                            </span>

                            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[#181615]">
                              {ev.name}
                            </span>

                            <span className="font-mono shrink-0 whitespace-nowrap text-[10px] text-[#8C837A]">
                              {formatShortDate(ev.dateTime)}
                            </span>
                          </button>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {submitting
              ? editingId
                ? 'Saving Changes...'
                : 'Publishing...'
              : editingId
                ? 'Save Coupon Changes'
                : 'Publish Promo Coupon'}
          </button>
        </form>

        {/* Active & Past Coupons Ledger */}
        <div className="min-w-0 space-y-3.5 rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5DDD0] pb-3">
            <h2 className="font-display text-lg font-semibold text-[#181615]">
              Published Coupons ({filteredCoupons.length})
            </h2>
            <button
              type="button"
              onClick={loadCoupons}
              className="text-xs font-semibold text-[#C84B31] hover:underline"
            >
              Refresh
            </button>
          </div>

          {/* Search & Status Filters */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C837A]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search promo code or description..."
                className="w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 py-1.5 pr-3 pl-8 text-xs text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {[
                { id: 'all', label: 'All' },
                { id: 'active', label: 'Active' },
                { id: 'paused', label: 'Paused' },
                { id: 'ended', label: 'Ended' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-[#181615] text-[#FAF7F2]'
                      : 'bg-[#FAF7F2] text-[#5C554E] hover:text-[#181615]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="h-44 animate-pulse rounded-lg bg-[#FAF7F2]" />
          ) : filteredCoupons.length === 0 ? (
            <div className="rounded-lg border border-dashed border-[#D8CEBE] px-4 py-10 text-center text-xs text-[#5C554E]">
              {coupons.length === 0
                ? 'No coupons created yet. Use a preset or create a promo code on the left.'
                : 'No coupons match your search or status filter.'}
            </div>
          ) : (
            <div className="max-h-[560px] space-y-3 overflow-y-auto pr-1">
              {filteredCoupons.map((coupon) => {
                const status = getCouponStatus(coupon);
                const pct =
                  coupon.usageLimit && coupon.usageLimit > 0
                    ? Math.min(100, Math.round((coupon.usedCount / coupon.usageLimit) * 100))
                    : 0;

                return (
                  <div
                    key={coupon._id}
                    className="space-y-2.5 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]/60 p-3.5"
                  >
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono rounded bg-[#181615] px-2 py-0.5 text-xs font-semibold text-[#FAF7F2]">
                            {coupon.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyCode(coupon.code)}
                            title="Copy coupon code"
                            className="inline-flex items-center gap-1 rounded border border-[#D8CEBE] bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5C554E] hover:text-[#181615]"
                          >
                            {copiedCode === coupon.code ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-[#1E4D3B]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                Copy
                              </>
                            )}
                          </button>
                          <StatusBadge tone={status.tone}>{status.label}</StatusBadge>
                          <span className="font-mono text-xs font-semibold text-[#C84B31] tabular-nums">
                            {coupon.discountType === 'percentage'
                              ? `${coupon.discountValue}% off`
                              : `${formatCurrency(coupon.discountValue)} off`}
                            {coupon.maxDiscountAmount
                              ? ` (max ${formatCurrency(coupon.maxDiscountAmount)})`
                              : ''}
                          </span>
                        </div>

                        {coupon.description && (
                          <p className="text-xs text-[#181615]">{coupon.description}</p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(coupon)}
                          title={`Edit ${coupon.code}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2 py-1 text-xs font-semibold text-[#181615] hover:border-[#C84B31] hover:text-[#C84B31]"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(coupon)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2 py-1 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4]"
                        >
                          <Power className="h-3 w-3" />
                          {coupon.isActive ? 'Pause' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(coupon)}
                          aria-label={`Delete coupon ${coupon.code}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#9E2A2B]/30 bg-white px-2 py-1 text-xs font-semibold text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>

                    {/* Eligibility Rules & Impact Metrics */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      {coupon.minOrderAmount > 0 && (
                        <span className="rounded border border-[#E5DDD0] bg-white px-2 py-0.5 font-mono text-[#5C554E]">
                          Min {formatCurrency(coupon.minOrderAmount)}
                        </span>
                      )}
                      {coupon.minTickets > 1 && (
                        <span className="rounded border border-[#E5DDD0] bg-white px-2 py-0.5 font-mono text-[#5C554E]">
                          Min {coupon.minTickets} seats
                        </span>
                      )}
                      <span className="rounded border border-[#E5DDD0] bg-white px-2 py-0.5 font-mono text-[#5C554E]">
                        {coupon.perUserLimit || 1}/patron
                      </span>
                      {coupon.expiresAt && (
                        <span className="rounded border border-[#E5DDD0] bg-white px-2 py-0.5 font-mono text-[#5C554E]">
                          Exp {formatShortDate(coupon.expiresAt)}
                        </span>
                      )}
                      {Array.isArray(coupon.applicableCategories) &&
                        coupon.applicableCategories.length > 0 && (
                          <span className="rounded border border-[#E5DDD0] bg-white px-2 py-0.5 font-mono capitalize text-[#5C554E]">
                            {coupon.applicableCategories.join(', ')}
                          </span>
                        )}
                      {Array.isArray(coupon.applicableEvents) &&
                        coupon.applicableEvents.length > 0 && (
                          <span className="rounded border border-[#C84B31]/30 bg-[#FFF5F2] px-2 py-0.5 font-mono text-[#C84B31]">
                            {coupon.applicableEvents
                              .map((ev) => ev?.eventCode || 'Show')
                              .join(', ')}
                          </span>
                        )}
                    </div>

                    <div className="space-y-1 border-t border-dashed border-[#E5DDD0] pt-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#5C554E] tabular-nums">
                        <span>
                          Used <strong className="text-[#181615]">{coupon.usedCount}</strong>
                          {coupon.usageLimit ? ` / ${coupon.usageLimit}` : ' (unlimited)'}
                        </span>
                        <span>
                          Saved patrons{' '}
                          <strong className="text-[#965B0A]">
                            {formatCurrency(coupon.totalDiscountGranted || 0)}
                          </strong>{' '}
                          &middot; Revenue{' '}
                          <strong className="text-[#1E4D3B]">
                            {formatCurrency(coupon.totalRevenueDriven || 0)}
                          </strong>
                        </span>
                      </div>

                      {coupon.usageLimit && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9DF]">
                          <div
                            className={`h-full rounded-full ${pct >= 90 ? 'bg-[#C84B31]' : 'bg-[#1E4D3B]'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
