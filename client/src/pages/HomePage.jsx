import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bookmark, Heart } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { bookingApi } from '../api/bookingApi';
import { extractErrorMessage } from '../api/axiosClient';
import { usePreferences } from '../hooks/usePreferences';
import { useWaitlist } from '../hooks/useWaitlist';
import EventSearchFilter from '../components/events/EventSearchFilter';
import EventList from '../components/events/EventList';
import BookTicketModal from '../components/events/BookTicketModal';
import JoinWaitlistModal from '../components/waitlist/JoinWaitlistModal';
import EventReviewsModal from '../components/reviews/EventReviewsModal';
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
  const [savedView, setSavedView] = useState('all'); // 'all' | 'wishlist' | 'favorites'

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [waitlistTarget, setWaitlistTarget] = useState(null);
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [toast, setToast] = useState(null);

  const {
    favoriteIds,
    wishlistIds,
    toggleFavorite,
    toggleWishlist,
    decrementSavedEventSeats,
    updateSavedEventRating,
  } = usePreferences();

  const {
    waitlistByEventId,
    joinWaitlist,
    leaveWaitlist,
    refreshWaitlistAndNotifications,
  } = useWaitlist();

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
    setSavedView('all');
    fetchUpcoming();
  };

  const handleToggleFavorite = async (event) => {
    try {
      const added = await toggleFavorite(event);
      setToast({
        type: 'success',
        message: added
          ? `Added "${event.name}" to Favorites.`
          : `Removed "${event.name}" from Favorites.`,
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Could not update favorites') });
    }
  };

  const handleToggleWishlist = async (event) => {
    try {
      const added = await toggleWishlist(event);
      setToast({
        type: 'success',
        message: added
          ? `Saved "${event.name}" to your Wishlist.`
          : `Removed "${event.name}" from your Wishlist.`,
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Could not update wishlist') });
    }
  };

  const handleConfirmBooking = async (eventId, tickets, seatNumbers, paymentId, payment) => {
    setBookingError('');
    setBookingSubmitting(true);
    try {
      await bookingApi.bookTickets(eventId, tickets, seatNumbers, paymentId);
      setEvents((prev) =>
        prev.map((evt) =>
          evt._id === eventId
            ? { ...evt, seatsAvailable: Math.max(0, evt.seatsAvailable - tickets) }
            : evt
        )
      );
      decrementSavedEventSeats(eventId, tickets);
      await refreshWaitlistAndNotifications();
      setSelectedEvent(null);
      setToast({
        type: 'success',
        message: payment?.transactionId
          ? `Payment ${payment.transactionId} approved & ${tickets} ticket${tickets > 1 ? 's' : ''} confirmed!`
          : `Confirmed ${tickets} ticket${tickets > 1 ? 's' : ''}! View details in My Bookings.`,
      });
    } catch (error) {
      setBookingError(extractErrorMessage(error, 'Could not complete booking'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleConfirmWaitlist = async (eventId, ticketsRequested) => {
    setWaitlistError('');
    setWaitlistSubmitting(true);
    try {
      const data = await joinWaitlist(eventId, ticketsRequested);
      setWaitlistTarget(null);
      setToast({
        type: 'success',
        message: `Joined waitlist at queue #${data.position}. We will alert you when seats open!`,
      });
    } catch (error) {
      setWaitlistError(extractErrorMessage(error, 'Could not join waitlist'));
    } finally {
      setWaitlistSubmitting(false);
    }
  };

  const handleLeaveWaitlist = async (event) => {
    try {
      await leaveWaitlist(event._id);
      setToast({
        type: 'success',
        message: `Removed from waitlist for "${event.name}".`,
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Could not leave waitlist') });
    }
  };

  const displayedEvents = useMemo(() => {
    if (savedView === 'wishlist') {
      return events.filter((evt) => wishlistIds.has(evt._id));
    }
    if (savedView === 'favorites') {
      return events.filter((evt) => favoriteIds.has(evt._id));
    }
    return events;
  }, [events, savedView, wishlistIds, favoriteIds]);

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
              Select a performance or gathering below, save to your wishlist, or mark your favorites.
            </p>
          </div>
          <p className="font-mono text-xs text-[#5C554E] tabular-nums">
            {displayedEvents.length} {displayedEvents.length === 1 ? 'listing' : 'listings'} available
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

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSavedView('all')}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            savedView === 'all'
              ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
              : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
          }`}
        >
          All Upcoming ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setSavedView('wishlist')}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            savedView === 'wishlist'
              ? 'border-[#1E4D3B] bg-[#1E4D3B] text-white'
              : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#1E4D3B]'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Wishlisted ({events.filter((e) => wishlistIds.has(e._id)).length})
        </button>
        <button
          type="button"
          onClick={() => setSavedView('favorites')}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
            savedView === 'favorites'
              ? 'border-[#C84B31] bg-[#C84B31] text-white'
              : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#C84B31]'
          }`}
        >
          <Heart className="h-3.5 w-3.5" />
          Favorites ({events.filter((e) => favoriteIds.has(e._id)).length})
        </button>
      </div>

      <EventList
        events={displayedEvents}
        loading={loading}
        favoriteIds={favoriteIds}
        wishlistIds={wishlistIds}
        waitlistByEventId={waitlistByEventId}
        onToggleFavorite={handleToggleFavorite}
        onToggleWishlist={handleToggleWishlist}
        onOpenReviews={setReviewTarget}
        onJoinWaitlist={(event) => {
          setWaitlistError('');
          setWaitlistTarget(event);
        }}
        onLeaveWaitlist={handleLeaveWaitlist}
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
        enablePayment
      />

      <JoinWaitlistModal
        key={waitlistTarget?._id || 'waitlist-closed'}
        event={waitlistTarget}
        isOpen={Boolean(waitlistTarget)}
        onClose={() => setWaitlistTarget(null)}
        onConfirm={handleConfirmWaitlist}
        isSubmitting={waitlistSubmitting}
        error={waitlistError}
      />

      <EventReviewsModal
        key={reviewTarget?._id || 'reviews-closed'}
        event={reviewTarget}
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
        onRatingUpdated={(eventId, stats) => {
          setEvents((prev) =>
            prev.map((evt) => (evt._id === eventId ? { ...evt, ...stats } : evt))
          );
          updateSavedEventRating(eventId, stats);
        }}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
