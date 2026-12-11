import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  Sparkles,
  Ticket,
  X,
} from 'lucide-react';
import {
  formatEventDate,
  formatShortDate,
  getCapacityMetrics,
  isEventStarted,
  isSoldOut,
} from '../../utils/formatters';

const FILTER_TABS = [
  { id: 'all', label: 'All Shows' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'soldout', label: 'Sold Out' },
  { id: 'past', label: 'Past' },
];

export default function GateEventSelector({
  events = [],
  selectedEventId = '',
  onSelectEvent,
  gateSummary = null,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  if (!Array.isArray(events) || events.length === 0) {
    return null;
  }

  const currentIndex = Math.max(
    0,
    events.findIndex((ev) => ev._id === selectedEventId)
  );
  const selectedEvent = events[currentIndex] || events[0];
  const selectedMetrics = getCapacityMetrics(selectedEvent);
  const selectedStarted = isEventStarted(selectedEvent.dateTime);
  const selectedSoldOut = isSoldOut(selectedEvent.seatsAvailable);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredEvents = events.filter((ev) => {
    const started = isEventStarted(ev.dateTime);
    const soldOut = isSoldOut(ev.seatsAvailable);

    if (statusFilter === 'upcoming' && started) return false;
    if (statusFilter === 'soldout' && !soldOut) return false;
    if (statusFilter === 'past' && !started) return false;

    if (!normalizedQuery) return true;
    const haystack = [ev.name, ev.eventCode, ev.venue, ev.category]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });

  const handleChoose = (eventId) => {
    onSelectEvent?.(eventId);
    setOpen(false);
  };

  const handleStep = (delta) => {
    if (events.length <= 1) return;
    const nextIndex = (currentIndex + delta + events.length) % events.length;
    onSelectEvent?.(events[nextIndex]._id);
  };

  return (
    <div ref={containerRef} className="relative space-y-2.5">
      {/* Top Spotlight Selector Card */}
      <div className="rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-3 sm:p-3.5">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#C84B31]">
              Active Gate Event
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-[#E5DDD0] bg-white px-2 py-0.5 font-mono text-[10px] text-[#5C554E]">
              <Sparkles className="h-2.5 w-2.5 text-[#1E4D3B]" />
              Auto-switches on scan
            </span>
          </div>

          {/* Stepper Controls + Dropdown Toggle */}
          <div className="flex items-center gap-1.5">
            {events.length > 1 && (
              <div className="inline-flex items-center rounded-lg border border-[#D8CEBE] bg-white">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  title="Previous show"
                  aria-label="Previous event"
                  className="p-1.5 text-[#5C554E] transition-colors hover:bg-[#F2EDE4] hover:text-[#181615]"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="border-x border-[#E5DDD0] px-2 font-mono text-[10px] font-semibold text-[#5C554E] tabular-nums">
                  {currentIndex + 1}/{events.length}
                </span>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  title="Next show"
                  aria-label="Next event"
                  className="p-1.5 text-[#5C554E] transition-colors hover:bg-[#F2EDE4] hover:text-[#181615]"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const nextOpen = !open;
            setOpen(nextOpen);
            if (nextOpen) {
              setTimeout(() => searchInputRef.current?.focus(), 20);
            }
          }}
          aria-expanded={open}
          aria-label="Select event for gate verification map"
          className="group flex w-full flex-col gap-3 rounded-xl border border-[#D8CEBE] bg-white p-3 text-left transition-all hover:border-[#C84B31] focus:border-[#C84B31] focus:outline-none sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex min-w-0 items-center gap-3">
            {selectedEvent.bannerUrl ? (
              <img
                src={selectedEvent.bannerUrl}
                alt={selectedEvent.name}
                className="h-12 w-12 shrink-0 rounded-lg border border-[#E5DDD0] object-cover"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg border border-[#E5DDD0] bg-[#181615] font-mono text-[10px] font-bold text-[#FAF7F2]">
                <span>{(selectedEvent.category || 'EVT').slice(0, 3).toUpperCase()}</span>
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-[#F2EDE4] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#181615]">
                  {selectedEvent.eventCode}
                </span>
                {selectedEvent.category && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#5C554E]">
                    {selectedEvent.category}
                  </span>
                )}
                {selectedStarted ? (
                  <span className="rounded bg-[#F2EDE4] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#6E6A65]">
                    Past Show
                  </span>
                ) : selectedSoldOut ? (
                  <span className="rounded bg-[#FFF8EB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#965B0A]">
                    Sold Out
                  </span>
                ) : (
                  <span className="rounded bg-[#EFF7F3] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#1E4D3B]">
                    Open
                  </span>
                )}
              </div>

              <p className="mt-0.5 truncate font-display text-base font-semibold text-[#181615] group-hover:text-[#C84B31]">
                {selectedEvent.name}
              </p>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#5C554E]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 text-[#C84B31]" />
                  {formatEventDate(selectedEvent.dateTime)}
                </span>
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="h-3 w-3 text-[#8C837A]" />
                  {selectedEvent.venue}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-dashed border-[#E5DDD0] pt-2 sm:border-t-0 sm:pt-0">
            <div className="text-left sm:text-right">
              <p className="font-mono text-xs font-semibold text-[#181615] tabular-nums">
                {selectedMetrics.booked}/{selectedMetrics.total} seats booked
              </p>
              {gateSummary ? (
                <p className="font-mono text-[11px] text-[#1E4D3B] tabular-nums">
                  {gateSummary.verifiedCount} checked in &middot; {gateSummary.pendingCount} pending
                </p>
              ) : (
                <p className="font-mono text-[11px] text-[#5C554E] tabular-nums">
                  {selectedMetrics.fillPct}% capacity
                </p>
              )}
            </div>

            <span className="inline-flex items-center gap-1 rounded-lg border border-[#D8CEBE] bg-[#FAF7F2] px-2.5 py-1.5 text-xs font-semibold text-[#181615] transition-colors group-hover:border-[#C84B31] group-hover:text-[#C84B31]">
              Switch
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </span>
          </div>
        </button>

        {/* One-Tap Quick-Switch Pills */}
        {events.length > 1 && (
          <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
              Quick pick:
            </span>
            {events.slice(0, 7).map((ev) => {
              const active = ev._id === selectedEvent._id;
              const { booked, total } = getCapacityMetrics(ev);
              return (
                <button
                  key={ev._id}
                  type="button"
                  onClick={() => handleChoose(ev._id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                    active
                      ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
                      : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:border-[#C84B31] hover:text-[#181615]'
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold">{ev.eventCode}</span>
                  <span className="max-w-[130px] truncate">{ev.name}</span>
                  <span
                    className={`font-mono text-[10px] tabular-nums ${
                      active ? 'text-[#E5DDD0]' : 'text-[#8C837A]'
                    }`}
                  >
                    {booked}/{total}
                  </span>
                </button>
              );
            })}
            {events.length > 7 && (
              <button
                type="button"
                onClick={() => {
                  setOpen(true);
                  setTimeout(() => searchInputRef.current?.focus(), 20);
                }}
                className="shrink-0 rounded-full border border-dashed border-[#C84B31]/50 px-2.5 py-1 font-mono text-[10px] font-semibold text-[#C84B31] hover:bg-[#FFF5F2]"
              >
                +{events.length - 7} more
              </button>
            )}
          </div>
        )}
      </div>

      {/* Searchable Popover Menu */}
      {open && (
        <div
          role="listbox"
          aria-label="Available events for gate verification"
          className="absolute right-0 left-0 z-30 mt-1 overflow-hidden rounded-2xl border border-[#D8CEBE] bg-white shadow-xl"
        >
          <div className="border-b border-[#E5DDD0] bg-[#FAF7F2] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C837A]" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by show name, event code (e.g. CNF-2026), venue, or category..."
                className="w-full rounded-lg border border-[#D8CEBE] bg-white py-2 pr-8 pl-9 text-xs text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear event search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[#8C837A] hover:text-[#181615]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {FILTER_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    statusFilter === tab.id
                      ? 'bg-[#181615] text-[#FAF7F2]'
                      : 'bg-white text-[#5C554E] hover:bg-[#F2EDE4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
              <span className="ml-auto font-mono text-[10px] text-[#8C837A]">
                {filteredEvents.length} match{filteredEvents.length === 1 ? '' : 'es'}
              </span>
            </div>
          </div>

          <div className="max-h-72 divide-y divide-[#F2EDE4] overflow-y-auto">
            {filteredEvents.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-[#5C554E]">
                No shows match your filter.{' '}
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setStatusFilter('all');
                  }}
                  className="font-semibold text-[#C84B31] underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              filteredEvents.map((ev) => {
                const isSelected = ev._id === selectedEvent._id;
                const metrics = getCapacityMetrics(ev);
                const started = isEventStarted(ev.dateTime);
                const soldOut = isSoldOut(ev.seatsAvailable);

                return (
                  <button
                    key={ev._id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => handleChoose(ev._id)}
                    className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                      isSelected ? 'bg-[#FFF5F2]' : 'hover:bg-[#FAF7F2]'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-[#F2EDE4] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#181615]">
                          {ev.eventCode}
                        </span>
                        <span className="truncate font-display text-sm font-semibold text-[#181615]">
                          {ev.name}
                        </span>
                        {started && (
                          <span className="rounded bg-[#F2EDE4] px-1.5 py-0.5 font-mono text-[9px] text-[#6E6A65]">
                            Past
                          </span>
                        )}
                        {!started && soldOut && (
                          <span className="rounded bg-[#FFF8EB] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#965B0A]">
                            Sold Out
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-[11px] text-[#5C554E]">
                        {formatShortDate(ev.dateTime)} &middot; {ev.venue}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      <div className="w-24 text-right">
                        <div className="flex items-center justify-end gap-1 font-mono text-[11px] font-semibold text-[#181615] tabular-nums">
                          <Ticket className="h-3 w-3 text-[#C84B31]" />
                          {metrics.booked}/{metrics.total}
                        </div>
                        <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE9DF]">
                          <div
                            className={`h-full rounded-full ${
                              metrics.fillPct >= 90 ? 'bg-[#C84B31]' : 'bg-[#1E4D3B]'
                            }`}
                            style={{ width: `${metrics.fillPct}%` }}
                          />
                        </div>
                      </div>

                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          isSelected
                            ? 'border-[#C84B31] bg-[#C84B31] text-white'
                            : 'border-[#D8CEBE] bg-white'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3" />}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
