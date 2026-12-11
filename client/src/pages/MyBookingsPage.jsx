import { useCallback, useEffect, useState } from 'react';
import { Receipt, Ticket } from 'lucide-react';
import { bookingApi } from '../api/bookingApi';
import { paymentApi } from '../api/paymentApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useWaitlist } from '../hooks/useWaitlist';
import BookingList from '../components/bookings/BookingList';
import DigitalTicketsModal from '../components/bookings/DigitalTicketsModal';
import EventReviewsModal from '../components/reviews/EventReviewsModal';
import ShareEventModal from '../components/events/ShareEventModal';
import StatusBadge from '../components/common/StatusBadge';
import Modal from '../components/common/Modal';
import Toast from '../components/common/Toast';
import { formatCurrency, formatShortDate } from '../utils/formatters';

export default function MyBookingsPage() {
  const { refreshWaitlistAndNotifications } = useWaitlist();
  const [activeTab, setActiveTab] = useState('bookings'); // 'bookings' | 'payments'
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [reviewTarget, setReviewTarget] = useState(null);
  const [ticketsTarget, setTicketsTarget] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const [bookingData, paymentData] = await Promise.all([
        bookingApi.getMyBookings(),
        paymentApi.getMyPayments(),
      ]);
      setBookings(bookingData);
      setPayments(paymentData);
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
      const refreshedPayments = await paymentApi.getMyPayments();
      setPayments(refreshedPayments);
      await refreshWaitlistAndNotifications();
      setConfirmTarget(null);
      setToast({
        type: 'success',
        message: updated.payment?.paymentStatus === 'refunded'
          ? 'Booking cancelled, seats restored, and payment automatically refunded.'
          : 'Booking cancelled and seats returned to box office inventory.',
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to cancel booking') });
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-3.5 py-5 sm:space-y-8 sm:px-6 sm:py-8">
      <section className="border-b border-[#E5DDD0] pb-5 sm:pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
          Patron Ledger
        </p>
        <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#181615] sm:text-3xl">
              My Bookings &amp; Receipts
            </h1>
            <p className="mt-1 text-sm text-[#5C554E]">
              Access QR digital passes, cancel upcoming reservations, and review payment receipts.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('bookings')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'bookings'
                  ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
                  : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              <Ticket className="h-3.5 w-3.5" />
              Bookings ({bookings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('payments')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === 'payments'
                  ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
                  : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
              }`}
            >
              <Receipt className="h-3.5 w-3.5" />
              Payment Ledger ({payments.length})
            </button>
          </div>
        </div>
      </section>

      {activeTab === 'bookings' ? (
        <BookingList
          bookings={bookings}
          loading={loading}
          onRequestCancel={setConfirmTarget}
          onOpenReviews={setReviewTarget}
          onOpenTickets={setTicketsTarget}
          onShare={setShareTarget}
          cancellingId={cancellingId}
        />
      ) : payments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-white px-6 py-12 text-center">
          <Receipt className="mx-auto h-7 w-7 text-[#8C837A]" />
          <p className="mt-2 text-sm font-medium text-[#181615]">
            No payment transactions recorded yet
          </p>
          <p className="mt-1 text-xs text-[#5C554E]">
            Completed, declined, and refunded checkout transactions appear here.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5DDD0] overflow-hidden rounded-xl border border-[#E5DDD0] bg-white">
          {payments.map((pay) => (
            <div
              key={pay._id}
              className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge
                    tone={
                      pay.status === 'succeeded'
                        ? 'pine'
                        : pay.status === 'refunded'
                          ? 'amber'
                          : 'crimson'
                    }
                  >
                    {pay.status === 'succeeded'
                      ? 'Paid'
                      : pay.status === 'refunded'
                        ? 'Refunded'
                        : 'Declined'}
                  </StatusBadge>
                  <span className="font-mono text-xs font-semibold text-[#181615]">
                    {pay.transactionId}
                  </span>
                  <span className="font-mono text-xs text-[#8C837A]">
                    {formatShortDate(pay.createdAt)}
                  </span>
                  {pay.couponCode && pay.discountAmount > 0 && (
                    <StatusBadge tone="pine" mono>
                      {pay.couponCode} · -{formatCurrency(pay.discountAmount)}
                    </StatusBadge>
                  )}
                </div>
                <p className="mt-1 text-sm font-semibold text-[#181615]">
                  {pay.event?.name || 'Event'} ({pay.event?.eventCode || 'N/A'})
                </p>
                <p className="font-mono text-xs text-[#5C554E]">
                  {pay.maskedDetails}
                  {pay.failureReason ? ` · ${pay.failureReason}` : ''}
                </p>
              </div>
              <span className="font-mono text-lg font-semibold text-[#181615] tabular-nums">
                {formatCurrency(pay.amount)}
              </span>
            </div>
          ))}
        </div>
      )}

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
          ? Your seats will be released back to the public box office
          {confirmTarget?.payment?.transactionId
            ? ' and your simulated payment will be automatically refunded.'
            : '.'}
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
        onShare={
          ticketsTarget?.event
            ? () => {
                setTicketsTarget(null);
                setShareTarget(ticketsTarget.event);
              }
            : null
        }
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
