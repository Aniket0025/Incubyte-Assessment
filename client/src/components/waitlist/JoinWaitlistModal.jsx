import { useState } from 'react';
import { BellRing, AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';
import { formatEventDate } from '../../utils/formatters';

export default function JoinWaitlistModal({
  event,
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  error,
}) {
  const [ticketsRequested, setTicketsRequested] = useState(1);

  if (!event) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(event._id, ticketsRequested);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Join Priority Waitlist"
      subtitle={`${event.eventCode} · ${event.venue}`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-sm text-[#9E2A2B]"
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
          <p className="mt-3 border-t border-dashed border-[#D8CEBE] pt-3 text-xs leading-relaxed text-[#5C554E]">
            This performance is currently sold out. Join the FIFO waitlist and we will notify you immediately if seats open via cancellations or new capacity.
          </p>
        </div>

        <div>
          <label
            htmlFor="waitlist-tickets"
            className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]"
          >
            Seats Needed
          </label>
          <input
            id="waitlist-tickets"
            type="number"
            min={1}
            max={20}
            step={1}
            required
            value={ticketsRequested}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              setTicketsRequested(Number.isNaN(val) ? 1 : Math.max(1, Math.min(20, val)));
            }}
            className="font-mono mt-1.5 w-32 rounded-lg border border-[#D8CEBE] bg-white px-3.5 py-2 text-base font-semibold tabular-nums text-[#181615] focus:border-[#C84B31] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-1">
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#181615] px-5 py-2 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B31] disabled:opacity-60"
          >
            <BellRing className="h-4 w-4" />
            {isSubmitting ? 'Joining...' : 'Notify Me When Available'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
