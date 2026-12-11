import { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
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
    <div ref={containerRef} className="relative w-full min-w-0">
      {/* Clean Single-Bar Event Picker */}
      <div className="flex w-full min-w-0 items-stretch gap-2">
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
          className={`group flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all ${
            open
              ? 'border-[#C84B31] bg-white ring-2 ring-[#C84B31]/15'
              : 'border-[#D8CEBE] bg-[#FAF7F2] hover:border-[#C84B31] hover:bg-white'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            {selectedEvent.bannerUrl ? (
              <img
                src={selectedEvent.bannerUrl}
                alt={selectedEvent.name}
                className="h-10 w-10 shrink-0 rounded-lg border border-[#E5DDD0] object-cover"
              />
            ) : (
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#181615] font-mono text-[10px] font-bold text-[#FAF7F2]">
                {(selectedEvent.category || 'EVT').slice(0, 3).toUpperCase()}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C84B31]">
                  {selectedEvent.eventCode}
                </span>
                <span className="text-[#D8CEBE]">&bull;</span>
                <span className="truncate font-display text-sm font-semibold text-[#181615] group-hover:text-[#C84B31] sm:text-base">
                  {selectedEvent.name}
                </span>
                {selectedStarted ? (
                  <span className="rounded bg-[#EFE9DF] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#6E6A65]">
                    Past
                  </span>
                ) : selectedSoldOut ? (
                  <span className="rounded bg-[#FFF8EB] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#965B0A]">
                    Sold Out
                  </span>
                ) : (
                  <span className="rounded bg-[#EFF7F3] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#1E4D3B]">
                    Open
                  </span>
                )}
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#5C554E]">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3 shrink-0 text-[#8C837A]" />
                  {formatEventDate(selectedEvent.dateTime)}
                </span>
                <span className="inline-flex min-w-0 items-center gap-1">
                  <MapPin className="h-3 w-3 shrink-0 text-[#8C837A]" />
                  <span className="truncate">{selectedEvent.venue}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-3">
            <div className="hidden text-right md:block">
              <p className="font-mono text-xs font-semibold text-[#181615] tabular-nums">
                {selectedMetrics.booked}/{selectedMetrics.total} booked
              </p>
              <p className="font-mono text-[10px] text-[#1E4D3B] tabular-nums">
                {gateSummary
                  ? `${gateSummary.verifiedCount} verified · ${gateSummary.pendingCount} pending`
                  : `${selectedMetrics.fillPct}% capacity`}
              </p>
            </div>

            <span className="inline-flex items-center gap-1 rounded-lg border border-[#D8CEBE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181615] transition-colors group-hover:border-[#C84B31] group-hover:text-[#C84B31]">
              <span className="hidden sm:inline">Change Show</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
              />
            </span>
          </div>
        </button>

        {/* Compact Prev / Next Stepper */}
        {events.length > 1 && (
          <div className="hidden shrink-0 items-center rounded-xl border border-[#D8CEBE] bg-[#FAF7F2] sm:inline-flex">
            <button
              type="button"
              onClick={() => handleStep(-1)}
              title="Previous show"
              aria-label="Previous event"
              className="flex h-full items-center rounded-l-xl px-2.5 text-[#5C554E] transition-colors hover:bg-white hover:text-[#181615]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="border-x border-[#E5DDD0] px-2 font-mono text-[11px] font-semibold text-[#5C554E] tabular-nums">
              {currentIndex + 1}/{events.length}
            </span>
            <button
              type="button"
              onClick={() => handleStep(1)}
              title="Next show"
              aria-label="Next event"
              className="flex h-full items-center rounded-r-xl px-2.5 text-[#5C554E] transition-colors hover:bg-white hover:text-[#181615]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>

      {/* Responsive 2-Column Popover Menu (Zero Horizontal Scroll) */}
      {open && (
        <div
          role="listbox"
          aria-label="Available events for gate verification"
          className="absolute right-0 left-0 z-30 mt-2 overflow-hidden rounded-2xl border border-[#D8CEBE] bg-white shadow-xl"
        >
          <div className="border-b border-[#E5DDD0] bg-[#FAF7F2] p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#8C837A]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search event by name, code, venue, or category..."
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

              <div className="flex flex-wrap items-center gap-1.5">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                      statusFilter === tab.id
                        ? 'bg-[#181615] text-[#FAF7F2]'
                        : 'border border-[#E5DDD0] bg-white text-[#5C554E] hover:border-[#181615] hover:text-[#181615]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto p-3">
            {filteredEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#D8CEBE] px-4 py-8 text-center text-xs text-[#5C554E]">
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
              <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                {filteredEvents.map((ev) => {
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
                      className={`flex min-w-0 items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all ${
                        isSelected
                          ? 'border-[#C84B31] bg-[#FFF5F2] ring-1 ring-[#C84B31]/25'
                          : 'border-[#E5DDD0] bg-[#FAF7F2]/50 hover:border-[#C84B31] hover:bg-white'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2.5">
                        {ev.bannerUrl ? (
                          <img
                            src={ev.bannerUrl}
                            alt={ev.name}
                            className="h-10 w-10 shrink-0 rounded-lg border border-[#E5DDD0] object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#181615] font-mono text-[10px] font-bold text-[#FAF7F2]">
                            {(ev.category || 'EVT').slice(0, 3).toUpperCase()}
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[10px] font-bold text-[#C84B31]">
                              {ev.eventCode}
                            </span>
                            {started && (
                              <span className="rounded bg-[#EFE9DF] px-1.5 py-0.5 font-mono text-[9px] text-[#6E6A65]">
                                Past
                              </span>
                            )}
                            {!started && soldOut && (
                              <span className="rounded bg-[#FFF8EB] px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#965B0A]">
                                Sold Out
                              </span>
                            )}
                          </div>
                          <p className="truncate font-display text-sm font-semibold text-[#181615]">
                            {ev.name}
                          </p>
                          <p className="truncate text-[11px] text-[#5C554E]">
                            {formatShortDate(ev.dateTime)} &middot; {ev.venue}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2.5">
                        <div className="w-16 text-right">
                          <span className="inline-flex items-center justify-end gap-1 font-mono text-[11px] font-semibold text-[#181615] tabular-nums">
                            <Ticket className="h-3 w-3 text-[#C84B31]" />
                            {metrics.booked}/{metrics.total}
                          </span>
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
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
