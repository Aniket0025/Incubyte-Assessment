import { useState } from 'react';
import { Minus, Plus, AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';
import { formatCurrency, formatEventDate } from '../../utils/formatters';

export default function BookTicketModal({ event, isOpen, onClose, onConfirm, isSubmitting, error }) {
  const [tickets, setTickets] = useState(1);

  if (!event) return null;

  const maxSeats = Math.max(1, event.seatsAvailable || 1);
  const totalPrice = event.ticketPrice * tickets;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(event._id, tickets);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Reserve Tickets"
      subtitle={`${event.eventCode} · ${event.venue}`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2.5 text-sm text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] p-4">
          <h3 className="font-display text-lg font-semibold text-[#181615]">{event.name}</h3>
          <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
            {formatEventDate(event.dateTime)}
          </p>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-[#D8CEBE] pt-3 text-xs">
            <span className="text-[#5C554E]">Available seats</span>
            <span className="font-mono font-semibold text-[#1E4D3B] tabular-nums">
              {event.seatsAvailable}
            </span>
          </div>
        </div>

        <div>
          <label htmlFor="ticket-count" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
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

        <div className="flex items-center justify-between rounded-lg bg-[#F2EDE4] px-4 py-3">
          <div>
            <p className="text-xs font-medium text-[#5C554E]">Total Amount</p>
            <p className="font-mono text-xs text-[#5C554E] tabular-nums">
              {tickets} &times; {formatCurrency(event.ticketPrice)}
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
            disabled={isSubmitting}
            className="rounded-lg bg-[#C84B31] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:opacity-60"
          >
            {isSubmitting ? 'Confirming...' : 'Confirm Booking'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
