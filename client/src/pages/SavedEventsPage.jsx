import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Heart } from 'lucide-react';
import { bookingApi } from '../api/bookingApi';
import { extractErrorMessage } from '../api/axiosClient';
import { usePreferences } from '../hooks/usePreferences';
import { useWaitlist } from '../hooks/useWaitlist';
import EventList from '../components/events/EventList';
import BookTicketModal from '../components/events/BookTicketModal';
import JoinWaitlistModal from '../components/waitlist/JoinWaitlistModal';
import EventReviewsModal from '../components/reviews/EventReviewsModal';
import ShareEventModal from '../components/events/ShareEventModal';
import Toast from '../components/common/Toast';

export default function SavedEventsPage() {
  const {
    wishlist,
    favorites,
    wishlistIds,
    favoriteIds,
    loading,
    toggleWishlist,
    toggleFavorite,
    decrementSavedEventSeats,
    updateSavedEventRating,
  } = usePreferences();

  const {
    waitlistByEventId,
    joinWaitlist,
    leaveWaitlist,
    refreshWaitlistAndNotifications,
  } = useWaitlist();

  const [activeTab, setActiveTab] = useState('wishlist');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [waitlistTarget, setWaitlistTarget] = useState(null);
  const [waitlistSubmitting, setWaitlistSubmitting] = useState(false);
  const [waitlistError, setWaitlistError] = useState('');
  const [reviewTarget, setReviewTarget] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [toast, setToast] = useState(null);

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

  const handleConfirmBooking = async (
    eventId,
    tickets,
    seatNumbers,
    paymentId,
    payment,
    couponCode
  ) => {
    setBookingError('');
    setBookingSubmitting(true);
    try {
      await bookingApi.bookTickets(eventId, tickets, seatNumbers, paymentId, couponCode);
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
        message: `Joined waitlist at queue #${data.position}.`,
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

  const activeEvents = activeTab === 'wishlist' ? wishlist : favorites;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3.5 py-5 sm:space-y-8 sm:px-6 sm:py-8">
      <section className="border-b border-[#E5DDD0] pb-5 sm:pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
          Curated Programme
        </p>
        <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#181615] sm:text-4xl">
              Wishlist &amp; Favorites
            </h1>
            <p className="mt-1.5 text-sm text-[#5C554E]">
              Track performances you plan to attend and keep your favorite productions close at hand.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('wishlist')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'wishlist'
                  ? 'border-[#1E4D3B] bg-[#1E4D3B] text-white'
                  : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              Wishlist ({wishlist.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('favorites')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
                activeTab === 'favorites'
                  ? 'border-[#C84B31] bg-[#C84B31] text-white'
                  : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              <Heart className="h-4 w-4" />
              Favorites ({favorites.length})
            </button>
          </div>
        </div>
      </section>

      <EventList
        events={activeEvents}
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
        onShare={setShareTarget}
        onBook={(event) => {
          setBookingError('');
          setSelectedEvent(event);
        }}
        emptyTitle={
          activeTab === 'wishlist' ? 'Your wishlist is empty' : 'No favorite events yet'
        }
        emptyDescription={
          activeTab === 'wishlist'
            ? 'Bookmark upcoming events you want to reserve later.'
            : 'Tap the heart icon on any event card to mark it as a favorite.'
        }
        emptyAction={
          <Link
            to="/"
            className="inline-flex items-center rounded-lg bg-[#C84B31] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A83B24]"
          >
            Explore Upcoming Events
          </Link>
        }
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
        onShare={(evt) => {
          setSelectedEvent(null);
          setShareTarget(evt);
        }}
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
        onRatingUpdated={updateSavedEventRating}
      />

      <ShareEventModal
        key={shareTarget?._id || 'share-closed'}
        event={shareTarget}
        isOpen={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
