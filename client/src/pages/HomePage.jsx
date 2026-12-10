import { useCallback, useEffect, useState } from 'react';
import { eventApi } from '../api/eventApi';
import { bookingApi } from '../api/bookingApi';
import { extractErrorMessage } from '../api/axiosClient';
import EventSearchFilter from '../components/events/EventSearchFilter';
import EventList from '../components/events/EventList';
import BookTicketModal from '../components/events/BookTicketModal';
import Toast from '../components/common/Toast';

const INITIAL_FILTERS = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export default function HomePage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [filters, setFilters] = useState(INITIAL_FILTERS);

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [toast, setToast] = useState(null);

  const fetchUpcoming = useCallback(async () => {
    setLoading(true);
    try {
      const data = await eventApi.getUpcoming();
      setEvents(data);
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to load events') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUpcoming();
  }, [fetchUpcoming]);

  const handleSearch = async () => {
    setSearching(true);
    try {
      const hasAnyFilter = Object.values(filters).some((value) => value !== '');
      const data = hasAnyFilter ? await eventApi.search(filters) : await eventApi.getUpcoming();
      setEvents(data);
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Search failed') });
    } finally {
      setSearching(false);
    }
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    fetchUpcoming();
  };

  const handleConfirmBooking = async (eventId, tickets) => {
    setBookingError('');
    setBookingSubmitting(true);
    try {
      await bookingApi.bookTickets(eventId, tickets);
      setEvents((prev) =>
        prev.map((evt) =>
          evt._id === eventId
            ? { ...evt, seatsAvailable: Math.max(0, evt.seatsAvailable - tickets) }
            : evt
        )
      );
      setSelectedEvent(null);
      setToast({
        type: 'success',
        message: `Confirmed ${tickets} ticket${tickets > 1 ? 's' : ''}! View details in My Bookings.`,
      });
    } catch (error) {
      setBookingError(extractErrorMessage(error, 'Could not complete booking'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
      <section className="border-b border-[#E5DDD0] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
          Live Box Office Schedule
        </p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#181615] sm:text-4xl">
              Upcoming Events
            </h1>
            <p className="mt-1.5 text-sm text-[#5C554E]">
              Select a performance or gathering below to lock in seats at current box office rates.
            </p>
          </div>
          <p className="font-mono text-xs text-[#5C554E] tabular-nums">
            {events.length} {events.length === 1 ? 'listing' : 'listings'} available
          </p>
        </div>
      </section>

      <EventSearchFilter
        filters={filters}
        onChange={setFilters}
        onSearch={handleSearch}
        onReset={handleReset}
        isSearching={searching}
      />

      <EventList
        events={events}
        loading={loading}
        onBook={(event) => {
          setBookingError('');
          setSelectedEvent(event);
        }}
      />

      <BookTicketModal
        key={selectedEvent?._id || 'closed'}
        event={selectedEvent}
        isOpen={Boolean(selectedEvent)}
        onClose={() => setSelectedEvent(null)}
        onConfirm={handleConfirmBooking}
        isSubmitting={bookingSubmitting}
        error={bookingError}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
