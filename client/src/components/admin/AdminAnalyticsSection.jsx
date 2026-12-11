import { useState } from 'react';
import {
  TrendingUp,
  Users,
  Ticket,
  BarChart3,
  QrCode,
  Star,
  RefreshCw,
  Download,
  AlertTriangle,
  CreditCard,
  PlusCircle,
  Tag,
  Building2,
  CalendarClock,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EventBanner from '../events/EventBanner';
import { formatCurrency, formatShortDate } from '../../utils/formatters';

const CATEGORY_COLORS = {
  concert: 'bg-[#C84B31]',
  conference: 'bg-[#181615]',
  theatre: 'bg-[#1E4D3B]',
  sports: 'bg-[#B87314]',
};

const METHOD_LABELS = {
  card: 'Card',
  upi: 'UPI',
  netbanking: 'NetBanking',
  wallet: 'Wallet',
};

const METHOD_COLORS = {
  card: 'bg-[#181615]',
  upi: 'bg-[#1E4D3B]',
  netbanking: 'bg-[#B87314]',
  wallet: 'bg-[#C84B31]',
};

const buildCsvContent = (analytics) => {
  const {
    overview,
    revenueByCategory = [],
    paymentBreakdown = [],
    topEvents = [],
    topCoupons = [],
    venueBreakdown = [],
  } = analytics;
  const lines = [
    'Section,Metric,Value,Extra',
    `Overview,Net Revenue,${overview.totalRevenue},Confirmed Orders: ${overview.confirmedBookings}`,
    `Overview,Gross Revenue,${overview.grossRevenue ?? overview.totalRevenue},Promo Discounts: ${overview.totalDiscounts || 0}`,
    `Overview,Average Order Value,${overview.averageOrderValue || 0},`,
    `Overview,Tickets Sold,${overview.ticketsSold},Open Seats: ${overview.seatsAvailable}`,
    `Overview,Occupancy Rate,${overview.occupancyRate}%,`,
    `Overview,Cancellation Rate,${overview.cancellationRate}%,Cancelled: ${overview.cancelledBookings}`,
    `Overview,Refunded Amount,${overview.refundedAmount || 0},Failed Payments: ${overview.failedPaymentsCount || 0}`,
    `Overview,Gate Check-ins,${overview.ticketsCheckedIn},Pending Entry: ${overview.validTicketsPendingEntry}`,
    ...revenueByCategory.map(
      (c) => `Category,${c.category},${c.revenue},Tickets: ${c.ticketsSold}`
    ),
    ...paymentBreakdown.map(
      (p) => `Payment Method,${p.method},${p.amount},Transactions: ${p.count}`
    ),
    ...topCoupons.map(
      (cp) => `Coupon,${cp.code},${cp.netRevenue},Redemptions: ${cp.redemptions} | Discount: ${cp.discountGranted}`
    ),
    ...venueBreakdown.map(
      (v) => `Venue,"${v.venue}",${v.revenue},Tickets: ${v.ticketsSold} | Shows: ${v.eventsCount}`
    ),
    ...topEvents.map(
      (e) => `Top Event,"${e.eventCode} - ${e.name}",${e.revenue},Occupancy: ${e.occupancyRate}%`
    ),
  ];
  return lines.join('\n');
};

export default function AdminAnalyticsSection({
  analytics,
  loading,
  onRefresh,
  onQuickAddSeats,
  refreshing = false,
}) {
  const [trendMetric, setTrendMetric] = useState('revenue'); // 'revenue' | 'tickets'

  if (loading && !analytics) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-xl border border-[#E5DDD0] bg-white"
            />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-64 animate-pulse rounded-xl border border-[#E5DDD0] bg-white" />
          <div className="h-64 animate-pulse rounded-xl border border-[#E5DDD0] bg-white" />
        </div>
      </div>
    );
  }

  if (!analytics) return null;

  const {
    overview,
    revenueByCategory = [],
    paymentBreakdown = [],
    topEvents = [],
    attentionEvents = [],
    bookingTrend = [],
    recentBookings = [],
    topCoupons = [],
    venueBreakdown = [],
    upcomingSchedule = [],
  } = analytics;

  const totalPasses =
    (overview.ticketsCheckedIn || 0) + (overview.validTicketsPendingEntry || 0);
  const checkInRate =
    overview.checkInRate ??
    (totalPasses > 0 ? Math.round(((overview.ticketsCheckedIn || 0) / totalPasses) * 1000) / 10 : 0);
  const aov =
    overview.averageOrderValue ??
    (overview.confirmedBookings > 0
      ? Math.round((overview.totalRevenue / overview.confirmedBookings) * 100) / 100
      : 0);

  const maxCategoryRevenue = Math.max(
    1,
    ...revenueByCategory.map((item) => item.revenue || 0)
  );
  const totalCategoryRevenue = Math.max(
    1,
    revenueByCategory.reduce((sum, item) => sum + (item.revenue || 0), 0)
  );
  const totalPaymentVolume = Math.max(
    1,
    paymentBreakdown.reduce((sum, item) => sum + (item.amount || 0), 0)
  );
  const maxTrendValue = Math.max(
    1,
    ...bookingTrend.map((item) =>
      trendMetric === 'tickets' ? item.tickets || 0 : item.revenue || 0
    )
  );
  const maxVenueRevenue = Math.max(1, ...venueBreakdown.map((v) => v.revenue || 0));

  const handleExportCsv = () => {
    const csv = buildCsvContent(analytics);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `marquee-analytics-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Command Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C554E]">
          <span className="h-2 w-2 rounded-full bg-[#1E4D3B]" />
          <BarChart3 className="h-3.5 w-3.5 text-[#C84B31]" />
          Box Office Telemetry &amp; Financial Summary
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:bg-[#F2EDE4]"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:bg-[#F2EDE4] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Primary Financial & Operations KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Net Revenue</span>
            <TrendingUp className="h-4 w-4 text-[#1E4D3B]" />
          </div>
          <p className="font-mono mt-2.5 text-3xl font-semibold text-[#1E4D3B] tabular-nums">
            {formatCurrency(overview.totalRevenue)}
          </p>
          <p className="font-mono mt-1.5 text-xs text-[#5C554E] tabular-nums">
            {overview.ticketsSold} sold &middot; {formatCurrency(overview.refundedAmount || 0)} refunded
          </p>
          {(overview.totalDiscounts || 0) > 0 && (
            <p className="font-mono mt-1 text-[11px] text-[#C84B31] tabular-nums">
              {formatCurrency(overview.totalDiscounts)} promo discounts applied
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Seat Occupancy</span>
            <Ticket className="h-4 w-4 text-[#C84B31]" />
          </div>
          <p className="font-mono mt-2.5 text-3xl font-semibold text-[#181615] tabular-nums">
            {overview.occupancyRate.toFixed(1)}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
            <div
              className="h-full rounded-full bg-[#C84B31]"
              style={{ width: `${Math.min(100, overview.occupancyRate)}%` }}
            />
          </div>
          <p className="font-mono mt-1.5 text-xs text-[#5C554E] tabular-nums">
            {overview.seatsAvailable} open &middot; AOV {formatCurrency(aov)}
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Cancellation Rate</span>
            <Users className="h-4 w-4 text-[#B87314]" />
          </div>
          <p className="font-mono mt-2.5 text-3xl font-semibold text-[#181615] tabular-nums">
            {overview.cancellationRate.toFixed(1)}%
          </p>
          <p className="font-mono mt-1.5 text-xs text-[#5C554E] tabular-nums">
            {overview.cancelledBookings} cancelled &middot; {overview.failedPaymentsCount || 0} declined
          </p>
          <p className="font-mono mt-1 text-[11px] text-[#8C837A] tabular-nums">
            {overview.confirmedBookings} confirmed orders
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Gate Check-ins</span>
            <QrCode className="h-4 w-4 text-[#181615]" />
          </div>
          <div className="mt-2.5 flex items-baseline justify-between gap-2">
            <p className="font-mono text-3xl font-semibold text-[#181615] tabular-nums">
              {overview.ticketsCheckedIn}
            </p>
            <span className="font-mono text-xs font-semibold text-[#1E4D3B] tabular-nums">
              {checkInRate.toFixed(1)}% scanned
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
            <div
              className="h-full rounded-full bg-[#1E4D3B]"
              style={{ width: `${Math.min(100, checkInRate)}%` }}
            />
          </div>
          <p className="font-mono mt-1.5 text-xs text-[#5C554E] tabular-nums">
            {overview.validTicketsPendingEntry} pending &middot; {overview.activeWaitlistRequests} waitlisted
          </p>
        </div>
      </div>

      {/* Secondary Inventory, Rating & Promo Pulse */}
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-[#E5DDD0] bg-[#F2EDE4]/70 p-4 sm:grid-cols-5">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Upcoming Shows
          </span>
          <p className="font-mono mt-0.5 text-lg font-semibold text-[#181615] tabular-nums">
            {overview.upcomingEvents} / {overview.totalEvents}
          </p>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Sold Out Shows
          </span>
          <p className="font-mono mt-0.5 text-lg font-semibold text-[#9E2A2B] tabular-nums">
            {overview.soldOutEvents}
          </p>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Registered Patrons
          </span>
          <p className="font-mono mt-0.5 text-lg font-semibold text-[#181615] tabular-nums">
            {overview.totalPatrons}
          </p>
        </div>
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Avg Event Rating
          </span>
          <p className="font-mono mt-0.5 inline-flex items-center gap-1 text-lg font-semibold text-[#181615] tabular-nums">
            <Star className="h-4 w-4 fill-[#B87314] text-[#B87314]" />
            {overview.averageEventRating > 0 ? overview.averageEventRating.toFixed(1) : '—'}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Active Coupons
          </span>
          <p className="font-mono mt-0.5 text-lg font-semibold text-[#1E4D3B] tabular-nums">
            {overview.activeCoupons || 0} / {overview.totalCoupons || 0}
          </p>
        </div>
      </div>

      {/* Attention Alerts Panel (Sold-Out / Low-Seat + Waitlist Demand) */}
      {attentionEvents.length > 0 && (
        <section className="rounded-xl border border-[#B87314]/35 bg-[#FFFDF8] p-5">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#B87314]" />
            <h3 className="font-display text-lg font-semibold text-[#181615]">
              Capacity &amp; Waitlist Alerts
            </h3>
          </div>
          <p className="mt-0.5 text-xs text-[#5C554E]">
            Upcoming shows running low or sold out with active patron demand.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {attentionEvents.map((evt) => (
              <div
                key={evt.eventId}
                className="flex flex-col justify-between gap-3 rounded-lg border border-[#E5DDD0] bg-white p-3.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono rounded bg-[#F2EDE4] px-2 py-0.5 text-[10px] font-medium text-[#181615]">
                      {evt.eventCode}
                    </span>
                    <StatusBadge tone={evt.seatsAvailable === 0 ? 'crimson' : 'amber'} mono>
                      {evt.seatsAvailable === 0 ? 'Sold Out' : `${evt.seatsAvailable} left`}
                    </StatusBadge>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#181615]">{evt.name}</p>
                  <p className="font-mono mt-0.5 text-[11px] text-[#5C554E] tabular-nums">
                    {evt.waitlistCount} waitlisted ({evt.requestedSeats || 0} seats requested)
                  </p>
                </div>

                {onQuickAddSeats && (
                  <button
                    type="button"
                    onClick={() => onQuickAddSeats(evt)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#1E4D3B]/30 bg-[#F4FAF7] px-3 py-1.5 text-xs font-semibold text-[#1E4D3B] transition-colors hover:bg-[#1E4D3B] hover:text-white"
                  >
                    <PlusCircle className="h-3.5 w-3.5" />
                    Replenish Seats
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Charts Row: Category Revenue, Payment Mix, Interactive Daily Trend */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Revenue by Category */}
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <h3 className="font-display text-lg font-semibold text-[#181615]">
            Revenue by Category
          </h3>
          <p className="mt-0.5 text-xs text-[#5C554E]">
            Confirmed ticket revenue across genres.
          </p>

          {revenueByCategory.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#8C837A]">
              No confirmed bookings recorded yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {revenueByCategory.map((row) => {
                const widthPct = Math.max(6, Math.round((row.revenue / maxCategoryRevenue) * 100));
                const sharePct = Math.round((row.revenue / totalCategoryRevenue) * 100);
                const barClass = CATEGORY_COLORS[row.category] || 'bg-[#C84B31]';

                return (
                  <div key={row.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-[#181615]">
                        {row.category}{' '}
                        <span className="font-mono text-[10px] font-normal text-[#8C837A]">
                          ({sharePct}%)
                        </span>
                      </span>
                      <span className="font-mono text-[#5C554E] tabular-nums">
                        {formatCurrency(row.revenue)} &middot; {row.ticketsSold}t
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
                      <div
                        className={`h-full rounded-full ${barClass} transition-all`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Payment Method Mix */}
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#181615]">
              Payment Method Mix
            </h3>
            <CreditCard className="h-4 w-4 text-[#5C554E]" />
          </div>
          <p className="mt-0.5 text-xs text-[#5C554E]">
            Breakdown of settled checkout methods.
          </p>

          {paymentBreakdown.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#8C837A]">
              No simulated checkout payments yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
                {paymentBreakdown.map((item) => {
                  const pct = Math.max(4, Math.round((item.amount / totalPaymentVolume) * 100));
                  return (
                    <div
                      key={item.method}
                      className={METHOD_COLORS[item.method] || 'bg-[#C84B31]'}
                      style={{ width: `${pct}%` }}
                      title={`${METHOD_LABELS[item.method] || item.method}: ${formatCurrency(item.amount)}`}
                    />
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {paymentBreakdown.map((item) => {
                  const share = Math.round((item.amount / totalPaymentVolume) * 100);
                  return (
                    <div
                      key={item.method}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            METHOD_COLORS[item.method] || 'bg-[#C84B31]'
                          }`}
                        />
                        <span className="font-semibold text-[#181615]">
                          {METHOD_LABELS[item.method] || item.method}
                        </span>
                        <span className="font-mono text-[10px] text-[#8C837A]">
                          ({share}%)
                        </span>
                      </div>
                      <span className="font-mono text-[#5C554E] tabular-nums">
                        {formatCurrency(item.amount)} &middot; {item.count}tx
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Daily Booking Trend with Revenue/Tickets Toggle */}
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#181615]">
                Daily Booking Activity
              </h3>
              <p className="mt-0.5 text-xs text-[#5C554E]">
                {trendMetric === 'tickets'
                  ? 'Confirmed seats sold per day.'
                  : 'Confirmed revenue across active days.'}
              </p>
            </div>
            <div className="inline-flex rounded-md border border-[#D8CEBE] bg-[#FAF7F2] p-0.5 text-[10px] font-semibold">
              <button
                type="button"
                onClick={() => setTrendMetric('revenue')}
                className={`rounded px-2 py-0.5 transition-colors ${
                  trendMetric === 'revenue'
                    ? 'bg-[#181615] text-[#FAF7F2]'
                    : 'text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                Rev
              </button>
              <button
                type="button"
                onClick={() => setTrendMetric('tickets')}
                className={`rounded px-2 py-0.5 transition-colors ${
                  trendMetric === 'tickets'
                    ? 'bg-[#181615] text-[#FAF7F2]'
                    : 'text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                Seats
              </button>
            </div>
          </div>

          {bookingTrend.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#8C837A]">
              No recent booking trend data yet.
            </p>
          ) : (
            <div className="mt-5 flex h-44 items-end gap-2 border-b border-[#E5DDD0] px-1 pt-4 pb-2">
              {bookingTrend.map((day) => {
                const value = trendMetric === 'tickets' ? day.tickets || 0 : day.revenue || 0;
                const heightPct = Math.max(10, Math.round((value / maxTrendValue) * 100));

                return (
                  <div
                    key={day.date}
                    className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${day.date}: ${formatCurrency(day.revenue)} (${day.tickets} tickets)`}
                  >
                    <span className="font-mono text-[10px] font-semibold text-[#5C554E] tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
                      {trendMetric === 'tickets' ? `${day.tickets}t` : formatCurrency(day.revenue)}
                    </span>
                    <div
                      className="w-full max-w-10 rounded-t-md bg-[#C84B31] transition-colors group-hover:bg-[#181615]"
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="font-mono text-[10px] text-[#5C554E] tabular-nums">
                      {day.date.slice(5)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Promotions ROI & Venue Leaderboard */}
      {(topCoupons.length > 0 || venueBreakdown.length > 0) && (
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#181615]">
                Promo Coupon Performance
              </h3>
              <Tag className="h-4 w-4 text-[#C84B31]" />
            </div>
            <p className="mt-0.5 text-xs text-[#5C554E]">
              Most redeemed discount codes &amp; net ticket revenue driven.
            </p>

            {topCoupons.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#8C837A]">
                No coupon redemptions yet.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-[#E5DDD0]">
                {topCoupons.map((cp) => (
                  <div
                    key={cp.code}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div>
                      <span className="font-mono rounded bg-[#181615] px-2 py-0.5 text-xs font-semibold text-[#FAF7F2]">
                        {cp.code}
                      </span>
                      <p className="font-mono mt-1 text-[11px] text-[#5C554E] tabular-nums">
                        {cp.redemptions} {cp.redemptions === 1 ? 'use' : 'uses'} &middot;{' '}
                        {formatCurrency(cp.discountGranted)} discounted
                      </p>
                    </div>
                    <span className="font-mono text-sm font-semibold text-[#1E4D3B] tabular-nums">
                      {formatCurrency(cp.netRevenue)} net
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-[#181615]">
                Venue Performance
              </h3>
              <Building2 className="h-4 w-4 text-[#1E4D3B]" />
            </div>
            <p className="mt-0.5 text-xs text-[#5C554E]">
              Box office revenue &amp; seat volume by venue.
            </p>

            {venueBreakdown.length === 0 ? (
              <p className="py-8 text-center text-xs text-[#8C837A]">
                Venue stats appear once tickets sell.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {venueBreakdown.map((v) => {
                  const widthPct = Math.max(8, Math.round((v.revenue / maxVenueRevenue) * 100));
                  return (
                    <div key={v.venue} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-[#181615]">{v.venue}</span>
                        <span className="font-mono shrink-0 text-[#5C554E] tabular-nums">
                          {formatCurrency(v.revenue)} &middot; {v.ticketsSold}t ({v.eventsCount}{' '}
                          {v.eventsCount === 1 ? 'show' : 'shows'})
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
                        <div
                          className="h-full rounded-full bg-[#1E4D3B]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Upcoming Show Operational Readiness */}
      {upcomingSchedule.length > 0 && (
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display flex items-center gap-2 text-lg font-semibold text-[#181615]">
                <CalendarClock className="h-4.5 w-4.5 text-[#C84B31]" />
                Upcoming Show Readiness
              </h3>
              <p className="mt-0.5 text-xs text-[#5C554E]">
                Chronological capacity fill rate &amp; revenue for upcoming box office listings.
              </p>
            </div>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {upcomingSchedule.map((show) => (
              <div
                key={show.eventId}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]/60 p-3.5"
              >
                <div className="flex items-start gap-3">
                  <div className="w-14 shrink-0">
                    <EventBanner
                      event={show}
                      heightClass="h-12"
                      roundedClass="rounded-lg"
                      showCategoryOverlay={false}
                      compact
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] font-semibold text-[#C84B31]">
                        {show.eventCode}
                      </span>
                      <span className="font-mono text-[10px] text-[#5C554E] tabular-nums">
                        {formatShortDate(show.dateTime)}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-semibold text-[#181615]">
                      {show.name}
                    </p>
                    <p className="truncate text-[11px] text-[#5C554E]">{show.venue}</p>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-dashed border-[#D8CEBE] pt-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono text-[#5C554E] tabular-nums">
                      {show.ticketsSold} sold &middot; {show.seatsAvailable} left
                    </span>
                    <span className="font-mono font-semibold text-[#1E4D3B] tabular-nums">
                      {formatCurrency(show.revenue)}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5DDD0]">
                    <div
                      className="h-full rounded-full bg-[#C84B31]"
                      style={{ width: `${Math.min(100, show.occupancyRate)}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Top Events & Recent Transactions */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Top Events */}
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <h3 className="font-display text-lg font-semibold text-[#181615]">
            Top Performing Shows
          </h3>
          {topEvents.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#8C837A]">
              Top events will appear once bookings are placed.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#E5DDD0]">
              {topEvents.map((evt, index) => (
                <div
                  key={evt.eventId}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="hidden w-12 shrink-0 sm:block">
                      <EventBanner
                        event={evt}
                        heightClass="h-9"
                        roundedClass="rounded-md"
                        showCategoryOverlay={false}
                        compact
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#C84B31]">
                          #{index + 1}
                        </span>
                        <span className="font-mono rounded bg-[#F2EDE4] px-1.5 py-0.5 text-[10px] font-medium text-[#5C554E]">
                          {evt.eventCode}
                        </span>
                        <p className="truncate text-sm font-semibold text-[#181615]">
                          {evt.name}
                        </p>
                      </div>
                      <p className="font-mono mt-0.5 text-[11px] text-[#5C554E] tabular-nums">
                        {evt.ticketsSold} sold &middot; {evt.occupancyRate}% full
                        {evt.reviewCount > 0 ? ` · ★ ${evt.averageRating.toFixed(1)}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="font-mono shrink-0 text-sm font-semibold text-[#1E4D3B] tabular-nums">
                    {formatCurrency(evt.revenue)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Bookings */}
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <h3 className="font-display text-lg font-semibold text-[#181615]">
            Recent Patron Transactions
          </h3>
          {recentBookings.length === 0 ? (
            <p className="py-8 text-center text-xs text-[#8C837A]">
              No patron transactions yet.
            </p>
          ) : (
            <div className="mt-4 divide-y divide-[#E5DDD0]">
              {recentBookings.map((tx) => (
                <div
                  key={tx._id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={tx.status === 'cancelled' ? 'crimson' : 'pine'}>
                        {tx.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}
                      </StatusBadge>
                      {tx.paymentMethod && (
                        <span className="font-mono rounded bg-[#F2EDE4] px-1.5 py-0.5 text-[10px] uppercase text-[#5C554E]">
                          {tx.paymentMethod}
                          {tx.paymentStatus === 'refunded' ? ' · refunded' : ''}
                        </span>
                      )}
                      {tx.couponCode && (
                        <span className="font-mono rounded bg-[#EFF7F3] px-1.5 py-0.5 text-[10px] font-semibold text-[#1E4D3B]">
                          {tx.couponCode}
                        </span>
                      )}
                      <p className="truncate text-sm font-semibold text-[#181615]">
                        {tx.patronName}
                      </p>
                    </div>
                    <p className="font-mono mt-0.5 truncate text-[11px] text-[#5C554E] tabular-nums">
                      {tx.eventCode} &middot; {tx.tickets}{' '}
                      {tx.tickets === 1 ? 'ticket' : 'tickets'} &middot;{' '}
                      {formatShortDate(tx.bookedAt)}
                    </p>
                  </div>
                  <span className="font-mono shrink-0 text-sm font-semibold text-[#181615] tabular-nums">
                    {formatCurrency(tx.totalPrice)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
