import { Calendar, MapPin, Ban, Share2, Star, QrCode } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EventBanner from '../events/EventBanner';
import {
  canCancelBooking,
  formatCurrency,
  formatEventDate,
  formatShortDate,
} from '../../utils/formatters';

export default function BookingCard({
  booking,
  onRequestCancel,
  onOpenReviews,
  onOpenTickets,
  onShare,
  isCancelling,
}) {
  const cancellable = canCancelBooking(booking);
  const isCancelled = booking.status === 'cancelled';
  const event = booking.event;

  return (
    <article
      className={`overflow-hidden rounded-xl border bg-white shadow-2xs transition-colors ${
        isCancelled ? 'border-[#E5DDD0] opacity-85' : 'border-[#E5DDD0]'
      }`}
    >
      {/* Top Body: Thumbnail + Details + Price */}
      <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-start">
          {event && (
            <div className="w-full shrink-0 sm:w-28">
              <EventBanner
                event={event}
                heightClass="h-28"
                roundedClass="rounded-lg"
                showCategoryOverlay={false}
                compact
              />
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={isCancelled ? 'crimson' : 'pine'}>
                {isCancelled ? 'Cancelled' : 'Confirmed'}
              </StatusBadge>
              {event?.eventCode && (
                <span className="font-mono whitespace-nowrap rounded bg-[#F2EDE4] px-2 py-0.5 text-xs font-medium text-[#5C554E] tabular-nums">
                  {event.eventCode}
                </span>
              )}
              <span className="font-mono whitespace-nowrap text-xs text-[#8C837A] tabular-nums">
                Booked {formatShortDate(booking.bookedAt)}
              </span>
              {booking.payment?.transactionId && (
                <StatusBadge
                  tone={booking.payment.paymentStatus === 'refunded' ? 'amber' : 'stone'}
                  mono
                >
                  {booking.payment.paymentStatus === 'refunded' ? 'Refunded' : 'Paid'} &middot;{' '}
                  {booking.payment.transactionId}
                </StatusBadge>
              )}
              {booking.couponCode && booking.discountAmount > 0 && (
                <StatusBadge tone="pine" mono>
                  {booking.couponCode} &middot; -{formatCurrency(booking.discountAmount)}
                </StatusBadge>
              )}
            </div>

            <h3 className="font-display text-xl leading-snug font-semibold text-[#181615]">
              {event?.name || 'Event no longer listed'}
            </h3>

            {event && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm text-[#5C554E]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C84B31]" />
                  {event.venue}
                </span>
                <span className="font-mono inline-flex items-center gap-1.5 text-xs tabular-nums">
                  <Calendar className="h-3.5 w-3.5 shrink-0 text-[#5C554E]" />
                  {formatEventDate(event.dateTime)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right Price Summary */}
        <div className="flex shrink-0 items-baseline justify-between gap-4 border-t border-dashed border-[#D8CEBE] pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 sm:text-right">
          <p className="font-mono whitespace-nowrap text-xs text-[#5C554E] tabular-nums">
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </p>
          <div className="flex items-baseline gap-1.5 sm:justify-end">
            {booking.subtotalPrice > booking.totalPrice && (
              <span className="font-mono text-xs text-[#8C837A] line-through tabular-nums">
                {formatCurrency(booking.subtotalPrice)}
              </span>
            )}
            <p className="font-mono text-2xl font-semibold text-[#181615] tabular-nums">
              {formatCurrency(booking.totalPrice)}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Ticket-Stub Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-[#D8CEBE] bg-[#FCFBF8] px-5 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {Array.isArray(booking.seatNumbers) && booking.seatNumbers.length > 0 ? (
            <>
              <span className="text-xs font-semibold text-[#5C554E]">Seats:</span>
              {booking.seatNumbers.map((seat) => (
                <span
                  key={seat}
                  className="font-mono rounded border border-[#E5DDD0] bg-white px-2 py-0.5 text-xs font-semibold text-[#181615] tabular-nums"
                >
                  {seat}
                </span>
              ))}
            </>
          ) : (
            <span className="font-mono text-xs text-[#8C837A]">General Admission</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenTickets && (
            <button
              type="button"
              onClick={() => onOpenTickets(booking)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#181615] px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B31]"
            >
              <QrCode className="h-3.5 w-3.5" />
              Digital Tickets
            </button>
          )}
          {event && onOpenReviews && (
            <button
              type="button"
              onClick={() => onOpenReviews(event)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:border-[#B87314]/50"
            >
              <Star className="h-3.5 w-3.5 fill-[#B87314] text-[#B87314]" />
              Rate &amp; Review
            </button>
          )}
          {event && onShare && (
            <button
              type="button"
              onClick={() => onShare(event)}
              aria-label={`Share ${event.name}`}
              title="Share event"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
          )}
          {cancellable && (
            <button
              type="button"
              disabled={isCancelling}
              onClick={() => onRequestCancel(booking)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-1.5 text-xs font-semibold text-[#9E2A2B] transition-colors hover:bg-[#9E2A2B] hover:text-white disabled:opacity-50"
            >
              <Ban className="h-3.5 w-3.5" />
              Cancel Booking
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
