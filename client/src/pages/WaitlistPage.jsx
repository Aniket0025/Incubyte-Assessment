import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Calendar, CheckCheck, Clock, MapPin, Share2, Ticket, Trash2 } from 'lucide-react';
import { bookingApi } from '../api/bookingApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useWaitlist } from '../hooks/useWaitlist';
import StatusBadge from '../components/common/StatusBadge';
import BookTicketModal from '../components/events/BookTicketModal';
import ShareEventModal from '../components/events/ShareEventModal';
import Toast from '../components/common/Toast';
import { formatCurrency, formatEventDate, formatShortDate } from '../utils/formatters';

export default function WaitlistPage() {
  const {
    waitlist,
    notifications,
    unreadCount,
    loading,
    leaveWaitlist,
    markNotificationRead,
    markAllNotificationsRead,
    refreshWaitlistAndNotifications,
  } = useWaitlist();

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [shareTarget, setShareTarget] = useState(null);
  const [bookingSubmitting, setBookingSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [toast, setToast] = useState(null);

  const handleLeave = async (entry) => {
    const eventId = entry.event?._id || entry.event;
    try {
      await leaveWaitlist(eventId);
      setToast({
        type: 'success',
        message: `Left the waitlist for "${entry.event?.name || 'event'}".`,
      });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to leave waitlist') });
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
      await refreshWaitlistAndNotifications();
      setSelectedEvent(null);
      setToast({
        type: 'success',
        message: payment?.transactionId
          ? `Payment ${payment.transactionId} approved & ${tickets} ticket${tickets > 1 ? 's' : ''} confirmed!`
          : `Confirmed ${tickets} ticket${tickets > 1 ? 's' : ''}! Your waitlist request is now fulfilled.`,
      });
    } catch (error) {
      setBookingError(extractErrorMessage(error, 'Could not complete booking'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-3.5 py-5 sm:space-y-10 sm:px-6 sm:py-8">
      <section className="border-b border-[#E5DDD0] pb-5 sm:pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
          Priority Queue &amp; Seat Alerts
        </p>
        <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#181615] sm:text-3xl">
              My Waitlist &amp; Notifications
            </h1>
            <p className="mt-1 text-sm text-[#5C554E]">
              Track your FIFO queue positions on sold-out shows and claim seats when alerts arrive.
            </p>
          </div>
          <Link
            to="/"
            className="text-xs font-semibold text-[#C84B31] hover:underline"
          >
            Browse Upcoming Events &rarr;
          </Link>
        </div>
      </section>

      {/* Active Waitlist Entries */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Active Waitlist ({waitlist.length})
          </h2>
        </div>

        {loading ? (
          <div className="h-32 animate-pulse rounded-xl border border-[#E5DDD0] bg-white" />
        ) : waitlist.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-white px-6 py-10 text-center">
            <Clock className="mx-auto h-7 w-7 text-[#8C837A]" />
            <h3 className="font-display mt-3 text-lg font-semibold text-[#181615]">
              No active waitlist requests
            </h3>
            <p className="mt-1 text-xs text-[#5C554E]">
              When an upcoming show is sold out, click &ldquo;Join Waitlist&rdquo; to get alerted as soon as seats reopen.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {waitlist.map((entry) => {
              const event = entry.event;
              const seatsOpen = (event?.seatsAvailable || 0) > 0;
              const notified = entry.status === 'notified';

              return (
                <article
                  key={entry._id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-[#E5DDD0] bg-white p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge tone={notified || seatsOpen ? 'pine' : 'amber'}>
                        {notified || seatsOpen ? 'Seats Open — Book Now' : `Queue #${entry.position}`}
                      </StatusBadge>
                      {event?.eventCode && (
                        <span className="font-mono rounded bg-[#F2EDE4] px-2 py-0.5 text-xs font-medium text-[#5C554E]">
                          {event.eventCode}
                        </span>
                      )}
                      <span className="font-mono text-xs text-[#5C554E] tabular-nums">
                        Requested: {entry.ticketsRequested}{' '}
                        {entry.ticketsRequested === 1 ? 'seat' : 'seats'}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-semibold text-[#181615]">
                      {event?.name || 'Event'}
                    </h3>

                    {event && (
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-[#5C554E]">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-[#C84B31]" />
                          {event.venue}
                        </span>
                        <span className="font-mono inline-flex items-center gap-1.5 tabular-nums">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatEventDate(event.dateTime)}
                        </span>
                        <span className="font-mono font-semibold text-[#181615]">
                          {formatCurrency(event.ticketPrice)} / seat
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2.5">
                    {event && seatsOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          setBookingError('');
                          setSelectedEvent(event);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E4D3B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#173D2F]"
                      >
                        <Ticket className="h-3.5 w-3.5" />
                        Book ({event.seatsAvailable} left)
                      </button>
                    )}
                    {event && (
                      <button
                        type="button"
                        onClick={() => setShareTarget(event)}
                        aria-label={`Share ${event.name}`}
                        title="Share event"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#181615] hover:border-[#C84B31] hover:text-[#C84B31]"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        Share
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleLeave(entry)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] px-3 py-2 text-xs font-semibold text-[#5C554E] hover:border-[#9E2A2B]/40 hover:text-[#9E2A2B]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Leave
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Seat Availability Notifications */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-[#181615]">
            Seat Availability Alerts ({notifications.length})
          </h2>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C84B31] hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              Mark all as read
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-white px-6 py-10 text-center">
            <Bell className="mx-auto h-7 w-7 text-[#8C837A]" />
            <p className="mt-2 text-sm font-medium text-[#181615]">No notifications yet</p>
            <p className="mt-1 text-xs text-[#5C554E]">
              You will receive an instant alert here when seats become available on waitlisted events.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#E5DDD0] overflow-hidden rounded-xl border border-[#E5DDD0] bg-white">
            {notifications.map((notif) => (
              <div
                key={notif._id}
                className={`flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center ${
                  notif.read ? 'bg-white' : 'bg-[#FAF7F2]'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2">
                    {!notif.read && <StatusBadge tone="pine">New</StatusBadge>}
                    <p className="text-sm font-semibold text-[#181615]">{notif.title}</p>
                    <span className="font-mono text-xs text-[#8C837A]">
                      {formatShortDate(notif.createdAt)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-[#5C554E]">{notif.message}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {notif.event && notif.event.seatsAvailable > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (!notif.read) markNotificationRead(notif._id);
                        setBookingError('');
                        setSelectedEvent(notif.event);
                      }}
                      className="rounded-lg bg-[#C84B31] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A83B24]"
                    >
                      Book Now
                    </button>
                  )}
                  {!notif.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(notif._id)}
                      className="rounded-lg border border-[#D8CEBE] px-3 py-2 text-xs font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
                    >
                      Mark read
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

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
