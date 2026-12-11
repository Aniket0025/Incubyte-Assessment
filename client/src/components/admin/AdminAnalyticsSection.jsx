import {
  TrendingUp,
  Users,
  Ticket,
  BarChart3,
  QrCode,
  Star,
  RefreshCw,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { formatCurrency, formatShortDate } from '../../utils/formatters';

const CATEGORY_COLORS = {
  concert: 'bg-[#C84B31]',
  conference: 'bg-[#181615]',
  theatre: 'bg-[#1E4D3B]',
  sports: 'bg-[#B87314]',
};

export default function AdminAnalyticsSection({
  analytics,
  loading,
  onRefresh,
  refreshing = false,
}) {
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
    topEvents = [],
    bookingTrend = [],
    recentBookings = [],
  } = analytics;

  const maxCategoryRevenue = Math.max(
    1,
    ...revenueByCategory.map((item) => item.revenue || 0)
  );
  const maxTrendRevenue = Math.max(1, ...bookingTrend.map((item) => item.revenue || 0));

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#5C554E]">
          <BarChart3 className="h-3.5 w-3.5 text-[#C84B31]" />
          Box Office Telemetry
        </div>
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

      {/* Primary KPI Grid */}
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
            {overview.ticketsSold} tickets sold &middot; {overview.confirmedBookings} orders
          </p>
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
            {overview.seatsAvailable} open seats remaining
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
            {overview.cancelledBookings} cancelled &middot; {overview.activeWaitlistRequests} waitlisted
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            <span>Gate Check-ins</span>
            <QrCode className="h-4 w-4 text-[#181615]" />
          </div>
          <p className="font-mono mt-2.5 text-3xl font-semibold text-[#181615] tabular-nums">
            {overview.ticketsCheckedIn}
          </p>
          <p className="font-mono mt-1.5 text-xs text-[#5C554E] tabular-nums">
            {overview.validTicketsPendingEntry} valid passes awaiting entry
          </p>
        </div>
      </div>

      {/* Secondary Inventory & Patron Pulse */}
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E5DDD0] bg-[#F2EDE4]/70 p-4 sm:grid-cols-4">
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
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Revenue by Category */}
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <h3 className="font-display text-lg font-semibold text-[#181615]">
            Revenue by Category
          </h3>
          <p className="mt-0.5 text-xs text-[#5C554E]">
            Confirmed ticket revenue grouped across programme genres.
          </p>

          {revenueByCategory.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#8C837A]">
              No confirmed bookings recorded yet.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {revenueByCategory.map((row) => {
                const widthPct = Math.max(6, Math.round((row.revenue / maxCategoryRevenue) * 100));
                const barClass = CATEGORY_COLORS[row.category] || 'bg-[#C84B31]';

                return (
                  <div key={row.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold capitalize text-[#181615]">
                        {row.category}
                      </span>
                      <span className="font-mono text-[#5C554E] tabular-nums">
                        {formatCurrency(row.revenue)} &middot; {row.ticketsSold} tickets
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

        {/* Daily Booking Trend */}
        <section className="rounded-xl border border-[#E5DDD0] bg-white p-5">
          <h3 className="font-display text-lg font-semibold text-[#181615]">
            Daily Booking Activity
          </h3>
          <p className="mt-0.5 text-xs text-[#5C554E]">
            Confirmed revenue trend across recent active days.
          </p>

          {bookingTrend.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#8C837A]">
              No recent booking trend data yet.
            </p>
          ) : (
            <div className="mt-5 flex h-44 items-end gap-2 border-b border-[#E5DDD0] px-1 pt-4 pb-2">
              {bookingTrend.map((day) => {
                const heightPct = Math.max(
                  10,
                  Math.round((day.revenue / maxTrendRevenue) * 100)
                );

                return (
                  <div
                    key={day.date}
                    className="group flex flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${day.date}: ${formatCurrency(day.revenue)} (${day.tickets} tickets)`}
                  >
                    <span className="font-mono text-[10px] font-semibold text-[#5C554E] tabular-nums opacity-0 transition-opacity group-hover:opacity-100">
                      {formatCurrency(day.revenue)}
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
                    <div className="flex items-center gap-2">
                      <StatusBadge tone={tx.status === 'cancelled' ? 'crimson' : 'pine'}>
                        {tx.status === 'cancelled' ? 'Cancelled' : 'Confirmed'}
                      </StatusBadge>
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
