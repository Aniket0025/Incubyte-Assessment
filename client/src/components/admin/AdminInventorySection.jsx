import { useMemo, useState } from 'react';
import {
  Download,
  LayoutGrid,
  RefreshCw,
  Search,
  Table2,
  X,
} from 'lucide-react';
import AdminEventTable from './AdminEventTable';
import {
  EVENT_CATEGORIES,
  formatCurrency,
  getCapacityMetrics,
  isEventStarted,
} from '../../utils/formatters';

const buildInventoryCsv = (events) => {
  const header = 'Code,Name,Venue,Category,Date,Price(INR),BookedSeats,OpenSeats,TotalCapacity,FillRate(%),UnsoldValue(INR),BannerSet';
  const rows = events.map((evt) => {
    const m = getCapacityMetrics(evt);
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    return [
      esc(evt.eventCode),
      esc(evt.name),
      esc(evt.venue),
      esc(evt.category),
      esc(new Date(evt.dateTime).toISOString()),
      evt.ticketPrice,
      m.booked,
      m.open,
      m.total,
      m.fillPct,
      m.unsoldValue,
      evt.bannerImage ? 'Yes' : 'Default',
    ].join(',');
  });
  return [header, ...rows].join('\n');
};

export default function AdminInventorySection({
  events = [],
  loading = false,
  onRefresh,
  onEdit,
  onAddSeats,
  onViewWaitlist,
  onInspectSeats,
  onDelete,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'upcoming' | 'low' | 'soldout' | 'past'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date_asc');
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  const summary = useMemo(() => {
    let upcoming = 0;
    let past = 0;
    let soldOut = 0;
    let low = 0;
    let openSeats = 0;
    let bookedSeats = 0;
    let unsoldValue = 0;

    for (const evt of events) {
      const m = getCapacityMetrics(evt);
      const ended = isEventStarted(evt.dateTime);
      openSeats += m.open;
      bookedSeats += m.booked;
      if (!ended) {
        upcoming += 1;
        unsoldValue += m.unsoldValue;
        if (m.open === 0) soldOut += 1;
        else if (m.open <= 10) low += 1;
      } else {
        past += 1;
      }
    }

    const totalCapacity = openSeats + bookedSeats;
    const fillPct = totalCapacity > 0 ? Math.round((bookedSeats / totalCapacity) * 1000) / 10 : 0;

    return {
      total: events.length,
      upcoming,
      past,
      soldOut,
      low,
      openSeats,
      bookedSeats,
      fillPct,
      unsoldValue: Math.round(unsoldValue * 100) / 100,
    };
  }, [events]);

  const processedEvents = useMemo(() => {
    const query = search.trim().toLowerCase();

    const filtered = events.filter((evt) => {
      if (categoryFilter !== 'all' && evt.category !== categoryFilter) {
        return false;
      }

      if (query) {
        const matches =
          evt.name?.toLowerCase().includes(query) ||
          evt.eventCode?.toLowerCase().includes(query) ||
          evt.venue?.toLowerCase().includes(query) ||
          evt.category?.toLowerCase().includes(query);
        if (!matches) return false;
      }

      const ended = isEventStarted(evt.dateTime);
      if (statusFilter === 'upcoming') return !ended;
      if (statusFilter === 'low') return !ended && evt.seatsAvailable > 0 && evt.seatsAvailable <= 10;
      if (statusFilter === 'soldout') return !ended && evt.seatsAvailable === 0;
      if (statusFilter === 'past') return ended;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'seats_asc') return (a.seatsAvailable || 0) - (b.seatsAvailable || 0);
      if (sortBy === 'fill_desc') return getCapacityMetrics(b).fillPct - getCapacityMetrics(a).fillPct;
      if (sortBy === 'price_desc') return (b.ticketPrice || 0) - (a.ticketPrice || 0);
      if (sortBy === 'recent') return new Date(b.createdAt || b.dateTime) - new Date(a.createdAt || a.dateTime);
      return new Date(a.dateTime) - new Date(b.dateTime);
    });
  }, [events, search, statusFilter, categoryFilter, sortBy]);

  const handleExportCsv = () => {
    const csv = buildInventoryCsv(processedEvents);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `marquee-inventory-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const statusPills = [
    { id: 'all', label: `All (${summary.total})` },
    { id: 'upcoming', label: `Upcoming (${summary.upcoming})` },
    { id: 'low', label: `Low Seats (${summary.low})` },
    { id: 'soldout', label: `Sold Out (${summary.soldOut})` },
    { id: 'past', label: `Ended (${summary.past})` },
  ];

  return (
    <div className="space-y-6">
      {/* 4 Inventory KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Total Listings
          </p>
          <p className="font-mono mt-2 text-2xl font-semibold text-[#181615] tabular-nums sm:text-3xl">
            {summary.total}
          </p>
          <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
            {summary.upcoming} upcoming &middot; {summary.past} ended
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Seat Pool &amp; Fill
          </p>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="font-mono text-2xl font-semibold text-[#1E4D3B] tabular-nums sm:text-3xl">
              {summary.openSeats}
            </p>
            <span className="font-mono text-xs font-semibold text-[#5C554E] tabular-nums">
              {summary.fillPct}% booked
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
            <div
              className="h-full rounded-full bg-[#1E4D3B]"
              style={{ width: `${Math.min(100, summary.fillPct)}%` }}
            />
          </div>
          <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
            {summary.bookedSeats} booked seats
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Capacity Alerts
          </p>
          <p className="font-mono mt-2 text-2xl font-semibold text-[#9E2A2B] tabular-nums sm:text-3xl">
            {summary.soldOut}
          </p>
          <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
            sold out &middot; {summary.low} running low (&le;10)
          </p>
        </div>

        <div className="rounded-xl border border-[#E5DDD0] bg-white p-4 sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Unsold Inventory Value
          </p>
          <p className="font-mono mt-2 text-2xl font-semibold text-[#181615] tabular-nums sm:text-3xl">
            {formatCurrency(summary.unsoldValue)}
          </p>
          <p className="font-mono mt-1 text-xs text-[#5C554E]">
            Across upcoming open seats
          </p>
        </div>
      </div>

      {/* Filter, Sort & Export Bar */}
      <div className="space-y-3 rounded-xl border border-[#E5DDD0] bg-[#F2EDE4]/70 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-2.5">
            <div className="relative w-full min-w-0 sm:min-w-[200px] sm:max-w-xs sm:flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C837A]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search code, title, venue..."
                aria-label="Filter inventory"
                className="w-full rounded-lg border border-[#D8CEBE] bg-white py-2 pr-8 pl-8.5 text-sm text-[#181615] focus:border-[#C84B31] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear inventory search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8C837A] hover:text-[#181615]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter inventory by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold capitalize text-[#181615] focus:border-[#C84B31] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {EVENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat} className="capitalize">
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort inventory"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#181615] focus:border-[#C84B31] focus:outline-none"
            >
              <option value="date_asc">Soonest Schedule</option>
              <option value="seats_asc">Lowest Seats First</option>
              <option value="fill_desc">Highest Fill Rate</option>
              <option value="price_desc">Highest Ticket Price</option>
              <option value="recent">Recently Created</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-[#D8CEBE] bg-white p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                aria-label="Table view"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[#181615] text-[#FAF7F2]'
                    : 'text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                <Table2 className="h-3.5 w-3.5" />
                Table
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                aria-label="Cards view"
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  viewMode === 'cards'
                    ? 'bg-[#181615] text-[#FAF7F2]'
                    : 'text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                Cards
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4] disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-dashed border-[#D8CEBE] pt-3">
          {statusPills.map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                statusFilter === pill.id
                  ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
                  : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="h-56 animate-pulse rounded-xl border border-[#E5DDD0] bg-white" />
      ) : (
        <AdminEventTable
          events={processedEvents}
          viewMode={viewMode}
          onEdit={onEdit}
          onAddSeats={onAddSeats}
          onViewWaitlist={onViewWaitlist}
          onInspectSeats={onInspectSeats}
          onDelete={onDelete}
        />
      )}
    </div>
  );
}
