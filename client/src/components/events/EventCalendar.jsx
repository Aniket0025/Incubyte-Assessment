import { useMemo, useState } from 'react';
import {
  BellOff,
  BellPlus,
  Bookmark,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  MapPin,
  Share2,
  Star,
  Ticket,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EventBanner from './EventBanner';
import {
  EVENT_CATEGORIES,
  formatCurrency,
  isSoldOut,
} from '../../utils/formatters';
import {
  WEEKDAY_LABELS,
  buildGoogleCalendarUrl,
  buildMonthGrid,
  downloadEventIcs,
  formatDayHeading,
  formatMonthYear,
  formatTimeOnly,
  getInitialCalendarFocus,
  groupEventsByDay,
  summarizeEventMonths,
  toDateKey,
  toMonthKey,
} from '../../utils/calendar';

const CATEGORY_ACCENT = {
  concert: {
    pill: 'border-[#C84B31]/30 bg-[#FFF4F1] text-[#C84B31]',
    dot: 'bg-[#C84B31]',
    label: 'Concert',
  },
  conference: {
    pill: 'border-[#1E4D3B]/30 bg-[#EFF7F3] text-[#1E4D3B]',
    dot: 'bg-[#1E4D3B]',
    label: 'Conference',
  },
  sports: {
    pill: 'border-[#B87314]/35 bg-[#FFF8EB] text-[#965B0A]',
    dot: 'bg-[#B87314]',
    label: 'Sports',
  },
  theatre: {
    pill: 'border-[#181615]/25 bg-[#F2EDE4] text-[#181615]',
    dot: 'bg-[#181615]',
    label: 'Theatre',
  },
};

export default function EventCalendar({
  events = [],
  loading = false,
  favoriteIds = new Set(),
  wishlistIds = new Set(),
  waitlistByEventId = new Map(),
  onToggleFavorite,
  onToggleWishlist,
  onOpenReviews,
  onJoinWaitlist,
  onLeaveWaitlist,
  onShare,
  onBook,
}) {
  const [mountNow] = useState(() => new Date());
  const todayKey = useMemo(() => toDateKey(mountNow), [mountNow]);

  const [categoryFilter, setCategoryFilter] = useState('all');
  const [agendaMode, setAgendaMode] = useState('day'); // 'day' | 'month'

  const filteredEvents = useMemo(() => {
    if (categoryFilter === 'all') return events;
    return events.filter((evt) => evt.category === categoryFilter);
  }, [events, categoryFilter]);

  const initialFocus = useMemo(
    () => getInitialCalendarFocus(events, mountNow),
    [events, mountNow]
  );

  // Allow user overrides to year/month/day while keeping initial focus synchronized with loaded events
  const [cursorOverride, setCursorOverride] = useState(null);
  const viewYear = cursorOverride?.year ?? initialFocus.year;
  const viewMonth = cursorOverride?.monthIndex ?? initialFocus.monthIndex;
  const selectedDateKey = cursorOverride?.dateKey ?? initialFocus.dateKey;

  const eventsByDay = useMemo(() => groupEventsByDay(filteredEvents), [filteredEvents]);
  const monthSummaries = useMemo(() => summarizeEventMonths(filteredEvents), [filteredEvents]);
  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const activeMonthKey = toMonthKey(viewYear, viewMonth);

  const monthEvents = useMemo(
    () =>
      filteredEvents
        .filter((evt) => {
          const d = new Date(evt.dateTime);
          return !Number.isNaN(d.getTime()) && toMonthKey(d.getFullYear(), d.getMonth()) === activeMonthKey;
        })
        .sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime)),
    [filteredEvents, activeMonthKey]
  );

  const selectedDayEvents = useMemo(
    () => eventsByDay.get(selectedDateKey) || [],
    [eventsByDay, selectedDateKey]
  );

  const agendaEvents = agendaMode === 'month' ? monthEvents : selectedDayEvents;

  const shiftMonth = (delta) => {
    const shifted = new Date(viewYear, viewMonth + delta, 1);
    const shiftedKey = toMonthKey(shifted.getFullYear(), shifted.getMonth());
    const firstEventInMonth = filteredEvents.find((evt) => {
      const d = new Date(evt.dateTime);
      return toMonthKey(d.getFullYear(), d.getMonth()) === shiftedKey;
    });
    setCursorOverride({
      year: shifted.getFullYear(),
      monthIndex: shifted.getMonth(),
      dateKey: firstEventInMonth ? toDateKey(firstEventInMonth.dateTime) : toDateKey(shifted),
    });
  };

  const jumpToToday = () => {
    setCursorOverride({
      year: mountNow.getFullYear(),
      monthIndex: mountNow.getMonth(),
      dateKey: todayKey,
    });
    setAgendaMode('day');
  };

  const jumpToMonthSummary = (summary) => {
    const firstInMonth = filteredEvents.find((evt) => {
      const d = new Date(evt.dateTime);
      return toMonthKey(d.getFullYear(), d.getMonth()) === summary.key;
    });
    setCursorOverride({
      year: summary.year,
      monthIndex: summary.monthIndex,
      dateKey: firstInMonth ? toDateKey(firstInMonth.dateTime) : `${summary.key}-01`,
    });
  };

  const jumpToNextEvent = () => {
    const nextFocus = getInitialCalendarFocus(filteredEvents, mountNow);
    setCursorOverride(nextFocus);
    setAgendaMode('day');
  };

  const handleSelectCell = (cell) => {
    setCursorOverride({
      year: cell.date.getFullYear(),
      monthIndex: cell.date.getMonth(),
      dateKey: cell.dateKey,
    });
    setAgendaMode('day');
  };

  if (loading) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="h-[480px] animate-pulse rounded-2xl border border-[#E5DDD0] bg-white" />
        <div className="h-[480px] animate-pulse rounded-2xl border border-[#E5DDD0] bg-white" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Toolbar: Month Navigation, Quick Jumps & Category Legend */}
      <div className="rounded-2xl border border-[#E5DDD0] bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-2xl font-semibold tracking-tight text-[#181615]">
              {formatMonthYear(viewYear, viewMonth)}
            </h2>
            <span className="font-mono rounded-full border border-[#E5DDD0] bg-[#FAF7F2] px-2.5 py-0.5 text-xs font-medium text-[#5C554E] tabular-nums">
              {monthEvents.length} {monthEvents.length === 1 ? 'show' : 'shows'} this month
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8CEBE] bg-[#FAF7F2] text-[#181615] transition-colors hover:bg-[#F2EDE4]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={jumpToToday}
              className="rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:bg-[#F2EDE4]"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D8CEBE] bg-[#FAF7F2] text-[#181615] transition-colors hover:bg-[#F2EDE4]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category Filters & Active Months Row */}
        <div className="mt-4 flex flex-col gap-3 border-t border-dashed border-[#E5DDD0] pt-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter calendar by category">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                categoryFilter === 'all'
                  ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
                  : 'border-[#D8CEBE] bg-[#FAF7F2] text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              All ({events.length})
            </button>
            {EVENT_CATEGORIES.map((category) => {
              const accent = CATEGORY_ACCENT[category];
              const count = events.filter((e) => e.category === category).length;
              const active = categoryFilter === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setCategoryFilter(category)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
                      : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:border-[#181615]/40 hover:text-[#181615]'
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${active ? 'bg-[#FAF7F2]' : accent.dot}`} />
                  {accent.label} ({count})
                </button>
              );
            })}
          </div>

          {monthSummaries.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#8C837A]">
                Jump:
              </span>
              {monthSummaries.map((summary) => {
                const isCurrentView = summary.key === activeMonthKey;
                return (
                  <button
                    key={summary.key}
                    type="button"
                    onClick={() => jumpToMonthSummary(summary)}
                    className={`font-mono rounded-md border px-2 py-0.5 text-[11px] font-semibold transition-colors tabular-nums ${
                      isCurrentView
                        ? 'border-[#C84B31] bg-[#C84B31] text-white'
                        : 'border-[#D8CEBE] bg-[#FAF7F2] text-[#5C554E] hover:border-[#C84B31] hover:text-[#C84B31]'
                    }`}
                  >
                    {summary.label} ({summary.count})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Main Split: Monthly Calendar Grid + Selected Day Playbill */}
      <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        {/* Month Matrix */}
        <section
          aria-label={`${formatMonthYear(viewYear, viewMonth)} schedule`}
          className="min-w-0 overflow-hidden rounded-2xl border border-[#E5DDD0] bg-white shadow-xs"
        >
          <div className="grid grid-cols-7 border-b border-[#E5DDD0] bg-[#F2EDE4]">
            {WEEKDAY_LABELS.map((day) => (
              <div
                key={day}
                className="font-mono py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7">
            {monthCells.map((cell) => {
              const dayEvents = eventsByDay.get(cell.dateKey) || [];
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDateKey;

              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => handleSelectCell(cell)}
                  aria-label={`${formatDayHeading(cell.dateKey)} — ${dayEvents.length} ${
                    dayEvents.length === 1 ? 'show' : 'shows'
                  }`}
                  aria-pressed={isSelected}
                  className={`group relative flex min-h-[76px] min-w-0 flex-col items-stretch justify-between border-b border-r border-[#E5DDD0] p-1.5 text-left transition-colors sm:min-h-[108px] sm:p-2 ${
                    isSelected
                      ? 'z-10 bg-[#FFF9F6] ring-2 ring-inset ring-[#C84B31]'
                      : cell.inCurrentMonth
                        ? 'bg-white hover:bg-[#FAF7F2]'
                        : 'bg-[#F7F3EC]/70 text-[#8C837A] hover:bg-[#F2EDE4]/70'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-mono inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                        isToday
                          ? 'bg-[#C84B31] text-white'
                          : isSelected
                            ? 'bg-[#181615] text-[#FAF7F2]'
                            : cell.inCurrentMonth
                              ? 'text-[#181615]'
                              : 'text-[#8C837A]'
                      }`}
                    >
                      {cell.dayOfMonth}
                    </span>

                    {dayEvents.length > 0 && (
                      <span className="font-mono text-[10px] font-semibold text-[#C84B31] sm:hidden">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  {/* Mobile dot cluster */}
                  {dayEvents.length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-1 sm:hidden">
                      {dayEvents.slice(0, 4).map((evt) => (
                        <span
                          key={evt._id}
                          className={`h-1.5 w-1.5 rounded-full ${
                            (CATEGORY_ACCENT[evt.category] || CATEGORY_ACCENT.concert).dot
                          }`}
                        />
                      ))}
                    </div>
                  )}

                  {/* Desktop/tablet event pills */}
                  <div className="mt-1.5 hidden space-y-1 sm:block">
                    {dayEvents.slice(0, 2).map((evt) => {
                      const accent = CATEGORY_ACCENT[evt.category] || CATEGORY_ACCENT.concert;
                      const soldOut = isSoldOut(evt.seatsAvailable);
                      return (
                        <div
                          key={evt._id}
                          className={`truncate rounded border px-1.5 py-0.5 text-[10px] font-medium leading-tight ${accent.pill} ${
                            soldOut ? 'opacity-65 line-through' : ''
                          }`}
                          title={`${formatTimeOnly(evt.dateTime)} · ${evt.name}`}
                        >
                          <span className="font-mono mr-1 font-semibold tabular-nums">
                            {formatTimeOnly(evt.dateTime).replace(':00 ', '')}
                          </span>
                          {evt.name}
                        </div>
                      );
                    })}
                    {dayEvents.length > 2 && (
                      <span className="font-mono block pl-1 text-[10px] font-semibold text-[#5C554E]">
                        +{dayEvents.length - 2} more
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Playbill / Agenda Side Panel */}
        <aside
          aria-label="Selected day playbill"
          className="flex min-w-0 flex-col rounded-2xl border border-[#E5DDD0] bg-white shadow-xs"
        >
          <div className="border-b border-[#E5DDD0] bg-[#FAF7F2] px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#C84B31]">
                Box Office Playbill
              </span>
              <div className="inline-flex rounded-lg border border-[#D8CEBE] bg-white p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setAgendaMode('day')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    agendaMode === 'day'
                      ? 'bg-[#181615] text-[#FAF7F2]'
                      : 'text-[#5C554E] hover:text-[#181615]'
                  }`}
                >
                  Day ({selectedDayEvents.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAgendaMode('month')}
                  className={`rounded-md px-2.5 py-1 transition-colors ${
                    agendaMode === 'month'
                      ? 'bg-[#181615] text-[#FAF7F2]'
                      : 'text-[#5C554E] hover:text-[#181615]'
                  }`}
                >
                  Month ({monthEvents.length})
                </button>
              </div>
            </div>

            <h3 className="font-display mt-2 text-lg font-semibold text-[#181615]">
              {agendaMode === 'month'
                ? `${formatMonthYear(viewYear, viewMonth)} Schedule`
                : formatDayHeading(selectedDateKey)}
            </h3>
          </div>

          <div className="max-h-[540px] flex-1 space-y-3 overflow-y-auto p-4">
            {agendaEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8CEBE] bg-[#FAF7F2]/60 px-4 py-10 text-center">
                <Clock className="h-7 w-7 text-[#8C837A]" />
                <p className="mt-2.5 text-sm font-semibold text-[#181615]">
                  No performances scheduled {agendaMode === 'month' ? 'this month' : 'on this date'}
                </p>
                <p className="mt-1 text-xs text-[#5C554E]">
                  Pick a highlighted date on the calendar or jump straight to the next show.
                </p>
                {filteredEvents.length > 0 && (
                  <button
                    type="button"
                    onClick={jumpToNextEvent}
                    className="mt-4 rounded-lg bg-[#C84B31] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A83B24]"
                  >
                    Jump to Next Show
                  </button>
                )}
              </div>
            ) : (
              agendaEvents.map((event) => {
                const accent = CATEGORY_ACCENT[event.category] || CATEGORY_ACCENT.concert;
                const soldOut = isSoldOut(event.seatsAvailable);
                const started = new Date(event.dateTime).getTime() <= mountNow.getTime();
                const isFavorited = favoriteIds.has(event._id);
                const isWishlisted = wishlistIds.has(event._id);
                const waitlistEntry = waitlistByEventId.get(event._id) || null;
                const reviewCount = event.reviewCount || 0;
                const averageRating = event.averageRating || 0;

                return (
                  <article
                    key={event._id}
                    className="overflow-hidden rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]/60 transition-colors hover:bg-white"
                  >
                    <EventBanner
                      event={event}
                      heightClass="h-24"
                      roundedClass="rounded-none"
                      showCategoryOverlay={false}
                    />
                    <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${accent.pill}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
                          {accent.label}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-[#5C554E] tabular-nums">
                          {agendaMode === 'month'
                            ? `${toDateKey(event.dateTime)} · ${formatTimeOnly(event.dateTime)}`
                            : formatTimeOnly(event.dateTime)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1">
                        {onShare && (
                          <button
                            type="button"
                            onClick={() => onShare(event)}
                            aria-label={`Share ${event.name}`}
                            title="Share event"
                            className="rounded-md border border-[#E5DDD0] bg-white p-1.5 text-[#5C554E] transition-colors hover:border-[#C84B31]/40 hover:text-[#C84B31]"
                          >
                            <Share2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {onToggleWishlist && (
                          <button
                            type="button"
                            onClick={() => onToggleWishlist(event)}
                            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                            className={`rounded-md border p-1.5 transition-colors ${
                              isWishlisted
                                ? 'border-[#1E4D3B]/30 bg-[#1E4D3B]/10 text-[#1E4D3B]'
                                : 'border-[#E5DDD0] bg-white text-[#5C554E] hover:text-[#1E4D3B]'
                            }`}
                          >
                            <Bookmark className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
                          </button>
                        )}
                        {onToggleFavorite && (
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(event)}
                            aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                            className={`rounded-md border p-1.5 transition-colors ${
                              isFavorited
                                ? 'border-[#C84B31]/30 bg-[#FFF4F1] text-[#C84B31]'
                                : 'border-[#E5DDD0] bg-white text-[#5C554E] hover:text-[#C84B31]'
                            }`}
                          >
                            <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-current' : ''}`} />
                          </button>
                        )}
                      </div>
                    </div>

                    <h4 className="font-display mt-2 text-base font-semibold text-[#181615]">
                      {event.name}
                    </h4>

                    <p className="mt-1 flex items-center gap-1.5 text-xs text-[#5C554E]">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C84B31]" />
                      <span className="truncate">{event.venue}</span>
                    </p>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-semibold text-[#181615] tabular-nums">
                          {formatCurrency(event.ticketPrice)}
                        </span>
                        {started ? (
                          <StatusBadge tone="stone">Started</StatusBadge>
                        ) : soldOut ? (
                          <StatusBadge tone="crimson">Sold Out</StatusBadge>
                        ) : event.seatsAvailable <= 10 ? (
                          <StatusBadge tone="amber" mono>
                            {event.seatsAvailable} left
                          </StatusBadge>
                        ) : (
                          <StatusBadge tone="pine" mono>
                            {event.seatsAvailable} open
                          </StatusBadge>
                        )}
                      </div>

                      {onOpenReviews && (
                        <button
                          type="button"
                          onClick={() => onOpenReviews(event)}
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5C554E] hover:text-[#C84B31]"
                        >
                          <Star className="h-3 w-3 fill-[#B87314] text-[#B87314]" />
                          <span className="font-mono tabular-nums">
                            {reviewCount > 0 ? `${averageRating.toFixed(1)} (${reviewCount})` : 'Reviews'}
                          </span>
                        </button>
                      )}
                    </div>

                    {/* Actions Row: Export to Calendar + Book / Waitlist */}
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-[#D8CEBE] pt-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => downloadEventIcs(event)}
                          title="Download .ics calendar file"
                          aria-label={`Download calendar invite for ${event.name}`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2 py-1 text-[11px] font-semibold text-[#5C554E] hover:text-[#181615]"
                        >
                          <CalendarPlus className="h-3 w-3" />
                          .ICS
                        </button>
                        <a
                          href={buildGoogleCalendarUrl(event)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Add to Google Calendar"
                          aria-label={`Add ${event.name} to Google Calendar`}
                          className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2 py-1 text-[11px] font-semibold text-[#5C554E] hover:text-[#181615]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Google
                        </a>
                      </div>

                      {started ? (
                        <span className="font-mono text-[11px] font-semibold text-[#6E6A65]">
                          Closed
                        </span>
                      ) : soldOut && waitlistEntry && onLeaveWaitlist ? (
                        <button
                          type="button"
                          onClick={() => onLeaveWaitlist(event)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#5C554E] hover:border-[#9E2A2B]/40 hover:text-[#9E2A2B]"
                        >
                          <BellOff className="h-3.5 w-3.5" />
                          Leave Waitlist
                        </button>
                      ) : soldOut && onJoinWaitlist ? (
                        <button
                          type="button"
                          onClick={() => onJoinWaitlist(event)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#181615] px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] hover:bg-[#B87314]"
                        >
                          <BellPlus className="h-3.5 w-3.5" />
                          Join Waitlist
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onBook(event)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#C84B31] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#A83B24]"
                        >
                          <Ticket className="h-3.5 w-3.5" />
                          Book Seats
                        </button>
                      )}
                    </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
