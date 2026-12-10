import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';
import { EVENT_CATEGORIES, toDateTimeLocalInput } from '../../utils/formatters';

const buildInitialForm = (initialEvent) => {
  if (!initialEvent) {
    return {
      eventCode: '',
      name: '',
      venue: '',
      category: 'concert',
      dateTime: '',
      ticketPrice: '',
      seatsAvailable: '',
    };
  }
  return {
    eventCode: initialEvent.eventCode || '',
    name: initialEvent.name || '',
    venue: initialEvent.venue || '',
    category: initialEvent.category || 'concert',
    dateTime: toDateTimeLocalInput(initialEvent.dateTime),
    ticketPrice: String(initialEvent.ticketPrice ?? ''),
    seatsAvailable: String(initialEvent.seatsAvailable ?? ''),
  };
};

export default function EventFormModal({
  isOpen,
  onClose,
  initialEvent,
  onSubmit,
  isSubmitting,
  error,
}) {
  const isEditing = Boolean(initialEvent);
  const [form, setForm] = useState(() => buildInitialForm(initialEvent));

  const handleChange = (field) => (event) => {
    setForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({
      eventCode: form.eventCode.trim(),
      name: form.name.trim(),
      venue: form.venue.trim(),
      category: form.category,
      dateTime: new Date(form.dateTime).toISOString(),
      ticketPrice: Number(form.ticketPrice),
      seatsAvailable: Number(form.seatsAvailable),
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Update Event' : 'Create New Event'}
      subtitle={isEditing ? `Editing ${initialEvent.eventCode}` : 'Add a new listing to the box office'}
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="evt-code" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Event Code
            </label>
            <input
              id="evt-code"
              type="text"
              required
              value={form.eventCode}
              onChange={handleChange('eventCode')}
              placeholder="CON-2026-01"
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm uppercase text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="evt-category" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Category
            </label>
            <select
              id="evt-category"
              value={form.category}
              onChange={handleChange('category')}
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm capitalize text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            >
              {EVENT_CATEGORIES.map((category) => (
                <option key={category} value={category} className="capitalize">
                  {category}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="evt-name" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Event Name
          </label>
          <input
            id="evt-name"
            type="text"
            required
            value={form.name}
            onChange={handleChange('name')}
            placeholder="Midnight Brass & Strings Ensemble"
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="evt-venue" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
            Venue
          </label>
          <input
            id="evt-venue"
            type="text"
            required
            value={form.venue}
            onChange={handleChange('venue')}
            placeholder="Royal Opera Conservatory"
            className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <label htmlFor="evt-dateTime" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Date &amp; Time
            </label>
            <input
              id="evt-dateTime"
              type="datetime-local"
              required
              value={form.dateTime}
              onChange={handleChange('dateTime')}
              className="mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-1">
            <label htmlFor="evt-price" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Price ($)
            </label>
            <input
              id="evt-price"
              type="number"
              required
              min="0"
              step="0.01"
              value={form.ticketPrice}
              onChange={handleChange('ticketPrice')}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm tabular-nums text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="evt-seats" className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]">
              Seats Available
            </label>
            <input
              id="evt-seats"
              type="number"
              required
              min="0"
              step="1"
              value={form.seatsAvailable}
              onChange={handleChange('seatsAvailable')}
              className="font-mono mt-1 w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 px-3 py-2 text-sm tabular-nums text-[#181615] focus:border-[#C84B31] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-[#E5DDD0] pt-4">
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
            className="rounded-lg bg-[#C84B31] px-5 py-2 text-sm font-semibold text-white hover:bg-[#A83B24] disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Event'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
