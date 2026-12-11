import { useEffect, useState } from 'react';
import { Minus, Plus, AlertCircle, Grid3X3, Hash } from 'lucide-react';
import Modal from '../common/Modal';
import SeatMapSelector from './SeatMapSelector';
import { eventApi } from '../../api/eventApi';
import { formatCurrency, formatEventDate } from '../../utils/formatters';

export default function BookTicketModal({ event, isOpen, onClose, onConfirm, isSubmitting, error }) {
  const [tickets, setTickets] = useState(1);
  const [mode, setMode] = useState('quantity'); // 'quantity' | 'map'
  const [seatMap, setSeatMap] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  useEffect(() => {
    if (!isOpen || !event?._id) return undefined;
    let active = true;

    const loadSeatMap = async () => {
      try {
        const data = await eventApi.getSeatMap(event._id);
        if (active && Array.isArray(data?.seats) && data.seats.length > 0) {
          setSeatMap(data);
          setMode('map');
        }
      } catch {
        // Fallback smoothly to quantity mode if seat map is unavailable
      }
    };

    loadSeatMap();
    return () => {
      active = false;
    };
  }, [isOpen, event?._id]);

  if (!event) return null;

  const maxSeats = Math.max(1, event.seatsAvailable || 1);
  const activeCount = mode === 'map' ? selectedSeats.length : tickets;
  const totalPrice = event.ticketPrice * activeCount;

  const handleToggleSeat = (seatNumber) => {
    setSelectedSeats((prev) =>
      prev.includes(seatNumber) ? prev.filter((s) => s !== seatNumber) : [...prev, seatNumber]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (mode === 'map') {
      if (selectedSeats.length === 0) return;
      onConfirm(event._id, selectedSeats.length, selectedSeats);
      return;
    }
    onConfirm(event._id, tickets);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reserve Tickets"
      subtitle={`${event.eventCode} · ${event.venue}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2.5 text-sm text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] p-3.5">
          <h3 className="font-display text-lg font-semibold text-[#181615]">{event.name}</h3>
          <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
            {formatEventDate(event.dateTime)}
          </p>
          <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-[#D8CEBE] pt-2.5 text-xs">
            <span className="text-[#5C554E]">Available seats</span>
            <span className="font-mono font-semibold text-[#1E4D3B] tabular-nums">
              {seatMap ? seatMap.seatsAvailable : event.seatsAvailable}
            </span>
          </div>
        </div>

        {seatMap && (
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] p-1">
            <button
              type="button"
              onClick={() => setMode('map')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'map'
                  ? 'bg-[#181615] text-[#FAF7F2]'
                  : 'text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              Pick Seats on Map
            </button>
            <button
              type="button"
              onClick={() => setMode('quantity')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                mode === 'quantity'
                  ? 'bg-[#181615] text-[#FAF7F2]'
                  : 'text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              <Hash className="h-3.5 w-3.5" />
              Quick Quantity
            </button>
          </div>
        )}

        {mode === 'map' && seatMap ? (
          <SeatMapSelector
            seats={seatMap.seats}
            selectedSeats={selectedSeats}
            onToggleSeat={handleToggleSeat}
          />
        ) : (
          <div>
            <label
              htmlFor="ticket-count"
              className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]"
            >
              Number of Tickets
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                disabled={tickets <= 1}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8CEBE] bg-white text-[#181615] hover:bg-[#F2EDE4] disabled:opacity-40"
                aria-label="Decrease ticket count"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-count"
                type="number"
                min={1}
                max={maxSeats}
                step={1}
                value={tickets}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  if (!Number.isNaN(parsed)) {
                    setTickets(Math.min(maxSeats, Math.max(1, parsed)));
                  }
                }}
                className="font-mono h-10 w-24 rounded-lg border border-[#D8CEBE] bg-white text-center text-base font-semibold tabular-nums text-[#181615] focus:border-[#C84B31] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                disabled={tickets >= maxSeats}
                className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8CEBE] bg-white text-[#181615] hover:bg-[#F2EDE4] disabled:opacity-40"
                aria-label="Increase ticket count"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between rounded-lg bg-[#F2EDE4] px-4 py-3">
          <div>
            <p className="text-xs font-medium text-[#5C554E]">Total Amount</p>
            <p className="font-mono text-xs text-[#5C554E] tabular-nums">
              {activeCount} &times; {formatCurrency(event.ticketPrice)}
            </p>
          </div>
          <span className="font-mono text-2xl font-semibold text-[#181615] tabular-nums">
            {formatCurrency(totalPrice)}
          </span>
        </div>

        <div className="flex items-center justify-end gap-3 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#D8CEBE] px-4 py-2 text-sm font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || (mode === 'map' && selectedSeats.length === 0)}
            className="rounded-lg bg-[#C84B31] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? 'Confirming...' : 'Confirm Booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
