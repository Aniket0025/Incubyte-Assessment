import { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';

export default function SeatMapSelector({
  seats = [],
  selectedSeats = [],
  onToggleSeat,
  onRefresh = null,
  isRefreshing = false,
}) {
  const rows = useMemo(() => {
    const grouped = new Map();
    for (const seat of seats) {
      if (!grouped.has(seat.row)) {
        grouped.set(seat.row, []);
      }
      grouped.get(seat.row).push(seat);
    }
    return Array.from(grouped.entries());
  }, [seats]);

  const selectedSet = useMemo(() => new Set(selectedSeats), [selectedSeats]);
  const bookedSet = useMemo(
    () => new Set(seats.filter((s) => s.status === 'booked').map((s) => s.seatNumber)),
    [seats]
  );
  const availableCount = seats.length - bookedSet.size;
  const bookedCount = bookedSet.size;

  if (seats.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-[#D8CEBE] bg-[#FAF7F2] px-4 py-6 text-center text-xs text-[#5C554E]">
        No seat map available for this listing.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Stage Indicator */}
      <div className="flex flex-col items-center">
        <div className="h-1.5 w-3/4 rounded-full bg-gradient-to-r from-[#E5DDD0] via-[#181615] to-[#E5DDD0]" />
        <span className="font-mono mt-1.5 text-[10px] uppercase tracking-[0.22em] text-[#5C554E]">
          Stage &middot; Front of House
        </span>
      </div>

      {/* Legend & Live Counts */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C554E]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded border border-[#D8CEBE] bg-white" />
            Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-[#C84B31]" />
            Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3.5 w-3.5 rounded bg-[#E5DDD0]" />
            Booked
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] tabular-nums text-[#5C554E]">
            {availableCount} available · {bookedCount} booked
          </span>
          {typeof onRefresh === 'function' && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh seat map"
              className="inline-flex items-center gap-1 rounded border border-[#D8CEBE] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#181615] hover:bg-[#F2EDE4] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${isRefreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Seat Rows */}
      <div className="max-h-56 space-y-2 overflow-y-auto rounded-lg border border-[#E5DDD0] bg-[#FAF7F2]/80 p-3">
        {rows.map(([rowLabel, rowSeats]) => (
          <div key={rowLabel} className="flex items-center gap-2">
            <span className="font-mono w-5 shrink-0 text-center text-[11px] font-semibold text-[#5C554E]">
              {rowLabel}
            </span>
            <div className="grid flex-1 grid-cols-5 gap-1.5 sm:grid-cols-10">
              {rowSeats.map((seat) => {
                const isBooked = seat.status === 'booked';
                const isSelected = selectedSet.has(seat.seatNumber);

                return (
                  <button
                    key={seat.seatNumber}
                    type="button"
                    disabled={isBooked}
                    aria-disabled={isBooked}
                    title={
                      isBooked
                        ? `Seat ${seat.seatNumber} is already booked`
                        : `Select seat ${seat.seatNumber}`
                    }
                    onClick={() => {
                      if (isBooked) return;
                      onToggleSeat(seat.seatNumber);
                    }}
                    aria-label={`Seat ${seat.seatNumber} (${isBooked ? 'booked' : isSelected ? 'selected' : 'available'})`}
                    aria-pressed={isSelected}
                    className={`font-mono h-9 rounded border text-[11px] font-semibold tabular-nums transition-all sm:h-7 sm:text-[10px] ${
                      isBooked
                        ? 'cursor-not-allowed border-[#D8CEBE] bg-[#E5DDD0] text-[#9B9186] line-through'
                        : isSelected
                          ? 'border-[#C84B31] bg-[#C84B31] text-white shadow-xs'
                          : 'border-[#D8CEBE] bg-white text-[#181615] hover:border-[#C84B31] hover:text-[#C84B31]'
                    }`}
                  >
                    {seat.seatNumber}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Selected Chips */}
      <div className="flex min-h-7 flex-wrap items-center gap-1.5 text-xs">
        <span className="font-semibold text-[#5C554E]">Selected:</span>
        {selectedSeats.length === 0 ? (
          <span className="text-[#8C837A]">Tap available seats above</span>
        ) : (
          selectedSeats.map((seat) => (
            <span
              key={seat}
              className="font-mono rounded-md bg-[#C84B31]/10 px-2 py-0.5 text-xs font-semibold text-[#C84B31]"
            >
              {seat}
            </span>
          ))
        )}
      </div>
    </div>
  );
}
