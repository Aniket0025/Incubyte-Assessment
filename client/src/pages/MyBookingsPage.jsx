import { useCallback, useEffect, useState } from 'react';
import { bookingApi } from '../api/bookingApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useWaitlist } from '../hooks/useWaitlist';
import BookingList from '../components/bookings/BookingList';
import DigitalTicketsModal from '../components/bookings/DigitalTicketsModal';
import EventReviewsModal from '../components/reviews/EventReviewsModal';
import Modal from '../components/common/Modal';
import Toast from '../components/common/Toast';

export default function MyBookingsPage() {
  const { refreshWaitlistAndNotifications } = useWaitlist();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [ticketsTarget, setTicketsTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await bookingApi.getMyBookings();
      setBookings(data);
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to load bookings') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!confirmTarget) return;
    setCancellingId(confirmTarget._id);
    try {
      const updated = await bookingApi.cancelBooking(confirmTarget._id);
      setBookings((prev) => prev.map((b) => (b._id === updated._id ? updated : b)));
      await refreshWaitlistAndNotifications();
      setConfirmTarget(null);
      setToast({
        type: 'success',
        message: 'Booking cancelled and seats returned to box office inventory.',
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to cancel booking') });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8 sm:px-6">
      <section className="border-b border-[#E5DDD0] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
          Patron Ledger
        </p>
        <div className="mt-2 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#181615]">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-[#5C554E]">
              Confirmed reservations may be cancelled any time before the event begins.
            </p>
          </div>
          <p className="font-mono text-xs text-[#5C554E] tabular-nums">
            {bookings.length} {bookings.length === 1 ? 'record' : 'records'}
          </p>
        </div>
      </section>

      <BookingList
        bookings={bookings}
        loading={loading}
        onRequestCancel={setConfirmTarget}
        onOpenReviews={setReviewTarget}
        onOpenTickets={setTicketsTarget}
        cancellingId={cancellingId}
      />

      <Modal
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Cancel Booking"
        subtitle={confirmTarget?.event?.name}
      >
        <p className="text-sm leading-relaxed text-[#5C554E]">
          Are you sure you want to cancel your reservation for{' '}
          <strong className="text-[#181615]">
            {confirmTarget?.tickets} {confirmTarget?.tickets === 1 ? 'ticket' : 'tickets'}
          </strong>
          ? Your seats will be released back to the public box office.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setConfirmTarget(null)}
            className="rounded-lg border border-[#D8CEBE] px-4 py-2 text-sm font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
          >
            Keep Reservation
          </button>
          <button
            type="button"
            disabled={Boolean(cancellingId)}
            onClick={handleConfirmCancel}
            className="rounded-lg bg-[#9E2A2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#822223] disabled:opacity-60"
          >
            {cancellingId ? 'Cancelling...' : 'Yes, Cancel Booking'}
          </button>
        </div>
      </Modal>

      <EventReviewsModal
        key={reviewTarget?._id || 'reviews-closed'}
        event={reviewTarget}
        isOpen={Boolean(reviewTarget)}
        onClose={() => setReviewTarget(null)}
      />

      <DigitalTicketsModal
        key={ticketsTarget?._id || 'tickets-closed'}
        booking={ticketsTarget}
        isOpen={Boolean(ticketsTarget)}
        onClose={() => setTicketsTarget(null)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
