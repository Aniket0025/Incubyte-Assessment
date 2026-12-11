import { Grid3X3, Pencil, PlusCircle, Trash2, Users } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EventBanner from '../events/EventBanner';
import {
  formatCurrency,
  formatEventDate,
  getCapacityMetrics,
  isEventStarted,
  isSoldOut,
} from '../../utils/formatters';

export default function AdminEventTable({
  events,
  viewMode = 'table',
  onEdit,
  onAddSeats,
  onViewWaitlist,
  onInspectSeats,
  onDelete,
}) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-white px-6 py-12 text-center text-sm text-[#5C554E]">
        No inventory listings match your active filters. Try resetting search or create a new event.
      </div>
    );
  }

  const renderSeatBadge = (event) => {
    const started = isEventStarted(event.dateTime);
    const soldOut = isSoldOut(event.seatsAvailable);
    if (started) return <StatusBadge tone="stone">Ended</StatusBadge>;
    if (soldOut) return <StatusBadge tone="crimson">Sold Out</StatusBadge>;
    if (event.seatsAvailable <= 10) {
      return (
        <StatusBadge tone="amber" mono>
          Low · {event.seatsAvailable}
        </StatusBadge>
      );
    }
    return (
      <StatusBadge tone="pine" mono>
        {event.seatsAvailable} open
      </StatusBadge>
    );
  };

  const renderActions = (event) => (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {onInspectSeats && (
        <button
          type="button"
          onClick={() => onInspectSeats(event)}
          className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#181615] hover:border-[#C84B31] hover:text-[#C84B31]"
          title="Inspect live seat grid"
        >
          <Grid3X3 className="h-3.5 w-3.5" />
          Map
        </button>
      )}
      {onViewWaitlist && (
        <button
          type="button"
          onClick={() => onViewWaitlist(event)}
          className="inline-flex items-center gap-1 rounded-md border border-[#B87314]/35 px-2.5 py-1.5 text-xs font-semibold text-[#965B0A] hover:bg-[#B87314] hover:text-white"
          title="Inspect waitlist queue"
        >
          <Users className="h-3.5 w-3.5" />
          Queue
        </button>
      )}
      <button
        type="button"
        onClick={() => onAddSeats(event)}
        className="inline-flex items-center gap-1 rounded-md border border-[#1E4D3B]/30 px-2.5 py-1.5 text-xs font-semibold text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white"
        title="Add seats"
      >
        <PlusCircle className="h-3.5 w-3.5" />
        Seats
      </button>
      <button
        type="button"
        onClick={() => onEdit(event)}
        className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] px-2.5 py-1.5 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4]"
        title="Edit event"
      >
        <Pencil className="h-3.5 w-3.5" />
        Edit
      </button>
      <button
        type="button"
        onClick={() => onDelete(event)}
        className="inline-flex items-center gap-1 rounded-md border border-[#9E2A2B]/30 px-2.5 py-1.5 text-xs font-semibold text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white"
        title="Delete event"
      >
        <Trash2 className="h-3.5 w-3.5" />
        Delete
      </button>
    </div>
  );

  const renderCard = (event) => {
    const metrics = getCapacityMetrics(event);
    return (
      <article
        key={event._id}
        className="flex flex-col justify-between overflow-hidden rounded-xl border border-[#E5DDD0] bg-white shadow-2xs"
      >
        <div>
          <EventBanner
            event={event}
            heightClass="h-28"
            roundedClass="rounded-none"
            showCategoryOverlay={false}
          />
          <div className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono rounded bg-[#F2EDE4] px-2 py-0.5 text-xs font-medium text-[#181615] tabular-nums">
                  {event.eventCode}
                </span>
                <span className="text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
                  {event.category}
                </span>
              </div>
              {renderSeatBadge(event)}
            </div>

            <div>
              <h3 className="font-display text-lg leading-snug font-semibold text-[#181615]">
                {event.name}
              </h3>
              <p className="mt-0.5 text-xs text-[#5C554E]">{event.venue}</p>
            </div>

            <div className="space-y-1.5 border-t border-dashed border-[#D8CEBE] pt-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono text-[#5C554E] tabular-nums">
                  {formatEventDate(event.dateTime)}
                </span>
                <span className="font-mono text-sm font-semibold text-[#181615] tabular-nums">
                  {formatCurrency(event.ticketPrice)}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px]">
                <span className="font-mono text-[#5C554E] tabular-nums">
                  {metrics.booked} / {metrics.total} booked ({metrics.fillPct}%)
                </span>
                <span className="font-mono text-[#1E4D3B] tabular-nums">
                  Unsold {formatCurrency(metrics.unsoldValue)}
                </span>
              </div>

              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
                <div
                  className="h-full rounded-full bg-[#C84B31]"
                  style={{ width: `${Math.min(100, metrics.fillPct)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-[#E5DDD0] bg-[#FCFBF8] px-4 py-3">
          {renderActions(event)}
        </div>
      </article>
    );
  };

  if (viewMode === 'cards') {
    return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{events.map(renderCard)}</div>;
  }

  return (
    <div className="space-y-3">
      {/* Mobile Card List (< 768px) */}
      <div className="space-y-3 md:hidden">{events.map(renderCard)}</div>

      {/* Desktop & Tablet Table (>= 768px) */}
      <div className="hidden overflow-hidden rounded-xl border border-[#E5DDD0] bg-white md:block">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E5DDD0] text-left text-sm">
            <thead className="bg-[#F2EDE4] text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C554E]">
              <tr>
                <th className="px-4 py-3.5">Show &amp; Venue</th>
                <th className="px-4 py-3.5">Schedule</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Capacity &amp; Fill</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DDD0]">
              {events.map((event) => {
                const metrics = getCapacityMetrics(event);
                return (
                  <tr key={event._id} className="transition-colors hover:bg-[#FAF7F2]/70">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="w-14 shrink-0">
                          <EventBanner
                            event={event}
                            heightClass="h-10"
                            roundedClass="rounded-md"
                            showCategoryOverlay={false}
                            compact
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono rounded bg-[#F2EDE4] px-1.5 py-0.5 text-[10px] font-semibold text-[#181615] tabular-nums">
                              {event.eventCode}
                            </span>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
                              {event.category}
                            </span>
                          </div>
                          <p className="mt-0.5 font-semibold text-[#181615]">{event.name}</p>
                          <p className="text-xs text-[#5C554E]">{event.venue}</p>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono px-4 py-3.5 text-xs whitespace-nowrap text-[#5C554E] tabular-nums">
                      {formatEventDate(event.dateTime)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="font-mono text-sm font-semibold text-[#181615] tabular-nums">
                        {formatCurrency(event.ticketPrice)}
                      </p>
                      <p className="font-mono text-[10px] text-[#5C554E] tabular-nums">
                        Unsold {formatCurrency(metrics.unsoldValue)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="w-32 space-y-1">
                        <div className="flex items-center justify-between font-mono text-[11px] text-[#5C554E] tabular-nums">
                          <span>
                            {metrics.booked}/{metrics.total}
                          </span>
                          <span>{metrics.fillPct}%</span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F2EDE4]">
                          <div
                            className="h-full rounded-full bg-[#C84B31]"
                            style={{ width: `${Math.min(100, metrics.fillPct)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">{renderSeatBadge(event)}</td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {renderActions(event)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
