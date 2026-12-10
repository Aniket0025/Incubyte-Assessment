import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';

export default function AddSeatsModal({
  event,
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  error,
}) {
  const [seats, setSeats] = useState(25);

  if (!event) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(event._id, seats);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Replenish Seat Inventory"
      subtitle={`${event.eventCode} · ${event.name}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-sm text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-between rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-3 text-sm">
          <span className="text-[#5C554E]">Current seats available</span>
          <span className="font-mono font-semibold text-[#181615] tabular-nums">
            {event.seatsAvailable}
          </span>
        </div>

        <div>
          <label htmlFor="add-seats-input" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Seats to Add
          </label>
          <input
            id="add-seats-input"
            type="number"
            min={1}
            step={1}
            required
            value={seats}
            onChange={(e) => setSeats(parseInt(e.target.value, 10) || 1)}
            className="font-mono mt-1.5 w-full rounded-lg border border-[#D8CEBE] bg-white px-3.5 py-2.5 text-base font-semibold tabular-nums text-[#181615] focus:border-[#C84B31] focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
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
            className="rounded-lg bg-[#1E4D3B] px-5 py-2 text-sm font-semibold text-white hover:bg-[#173D2F] disabled:opacity-60"
          >
            {isSubmitting ? 'Adding...' : `Add ${seats} Seats`}
          </button>
        </div>
      </form>
    </Modal>
  );
}
