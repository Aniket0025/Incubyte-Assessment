import { BellPlus, BellOff, Bookmark, Calendar, Heart, MapPin, Share2, Star, Ticket } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import EventBanner from './EventBanner';
import { formatCurrency, formatEventDate, isEventStarted, isSoldOut } from '../../utils/formatters';

export default function EventCard({
  event,
  onBook,
  onOpenReviews,
  onJoinWaitlist,
  onLeaveWaitlist,
  onShare,
  waitlistEntry = null,
  isFavorited = false,
  isWishlisted = false,
  onToggleFavorite,
  onToggleWishlist,
}) {
  const started = isEventStarted(event.dateTime);
  const soldOut = isSoldOut(event.seatsAvailable);
  const disabled = started || soldOut;
  const reviewCount = event.reviewCount || 0;
  const averageRating = event.averageRating || 0;

  const getAvailabilityBadge = () => {
    if (started) return <StatusBadge tone="stone">Event Started</StatusBadge>;
    if (soldOut) {
      if (waitlistEntry) {
        return (
          <StatusBadge tone="amber" mono>
            Waitlist #{waitlistEntry.position || 1}
          </StatusBadge>
        );
      }
      return <StatusBadge tone="crimson">Sold Out</StatusBadge>;
    }
    if (waitlistEntry?.status === 'notified') {
      return (
        <StatusBadge tone="pine" mono>
          Seats Open ({event.seatsAvailable})
        </StatusBadge>
      );
    }
    if (event.seatsAvailable <= 10) {
      return (
        <StatusBadge tone="amber" mono>
          Only {event.seatsAvailable} left
        </StatusBadge>
      );
    }
    return (
      <StatusBadge tone="pine" mono>
        {event.seatsAvailable} seats open
      </StatusBadge>
    );
  };

  const renderActionButton = () => {
    if (started) {
      return (
        <button
          type="button"
          disabled
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#E5DDD0] px-4 py-2.5 text-sm font-semibold text-[#6E6A65] cursor-not-allowed"
        >
          <Ticket className="h-4 w-4" />
          Closed
        </button>
      );
    }

    if (soldOut && waitlistEntry && onLeaveWaitlist) {
      return (
        <button
          type="button"
          onClick={() => onLeaveWaitlist(event)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#5C554E] transition-colors hover:border-[#9E2A2B]/40 hover:text-[#9E2A2B]"
        >
          <BellOff className="h-3.5 w-3.5" />
          Leave Waitlist
        </button>
      );
    }

    if (soldOut && onJoinWaitlist) {
      return (
        <button
          type="button"
          onClick={() => onJoinWaitlist(event)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#181615] px-3.5 py-2.5 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#B87314]"
        >
          <BellPlus className="h-3.5 w-3.5" />
          Join Waitlist
        </button>
      );
    }

    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onBook(event)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:cursor-not-allowed disabled:bg-[#E5DDD0] disabled:text-[#6E6A65]"
      >
        <Ticket className="h-4 w-4" />
        {soldOut ? 'Sold Out' : 'Book'}
      </button>
    );
  };

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#E5DDD0] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFC3B0] hover:shadow-md">
      <div>
        <EventBanner
          event={event}
          heightClass="h-36 sm:h-40"
          roundedClass="rounded-t-xl"
          showCategoryOverlay={false}
        />
        <div className="p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-[#F2EDE4] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#5C554E]">
              {event.category}
            </span>
            <span className="font-mono text-xs font-medium text-[#5C554E] tabular-nums">
              {event.eventCode}
            </span>
          </div>

          {(onToggleFavorite || onToggleWishlist) && (
            <div className="flex items-center gap-1.5">
              {onToggleWishlist && (
                <button
                  type="button"
                  onClick={() => onToggleWishlist(event)}
                  aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                  aria-pressed={isWishlisted}
                  title={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                    isWishlisted
                      ? 'border-[#1E4D3B]/30 bg-[#1E4D3B]/10 text-[#1E4D3B]'
                      : 'border-[#E5DDD0] bg-[#FAF7F2] text-[#5C554E] hover:border-[#1E4D3B]/40 hover:text-[#1E4D3B]'
                  }`}
                >
                  <Bookmark className={`h-3.5 w-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
                </button>
              )}
              {onToggleFavorite && (
                <button
                  type="button"
                  onClick={() => onToggleFavorite(event)}
                  aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                  aria-pressed={isFavorited}
                  title={isFavorited ? 'Remove from favorites' : 'Mark as favorite'}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                    isFavorited
                      ? 'border-[#C84B31]/30 bg-[#C84B31]/10 text-[#C84B31]'
                      : 'border-[#E5DDD0] bg-[#FAF7F2] text-[#5C554E] hover:border-[#C84B31]/40 hover:text-[#C84B31]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-current' : ''}`} />
                </button>
              )}
            </div>
          )}
        </div>

        <h3 className="font-display mt-3 text-lg leading-snug font-semibold text-[#181615] sm:text-xl">
          {event.name}
        </h3>

        <div className="mt-3.5 space-y-2 text-sm text-[#5C554E]">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C84B31]" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-start gap-2">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-[#5C554E]" />
            <span className="font-mono text-xs leading-5 tabular-nums">
              {formatEventDate(event.dateTime)}
            </span>
          </div>
        </div>

        {(onOpenReviews || onShare) && (
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {onOpenReviews && (
              <button
                type="button"
                onClick={() => onOpenReviews(event)}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5DDD0] bg-[#FAF7F2] px-2.5 py-1 text-xs font-medium text-[#5C554E] transition-colors hover:border-[#B87314]/50 hover:text-[#181615]"
              >
                <Star
                  className={`h-3.5 w-3.5 ${
                    reviewCount > 0 ? 'fill-[#B87314] text-[#B87314]' : 'text-[#8C837A]'
                  }`}
                />
                {reviewCount > 0 ? (
                  <span className="font-mono tabular-nums">
                    {averageRating.toFixed(1)} ({reviewCount}{' '}
                    {reviewCount === 1 ? 'review' : 'reviews'})
                  </span>
                ) : (
                  <span>Rate &amp; Review</span>
                )}
              </button>
            )}
            {onShare && (
              <button
                type="button"
                onClick={() => onShare(event)}
                aria-label={`Share ${event.name}`}
                title="Share event"
                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5DDD0] bg-[#FAF7F2] px-2.5 py-1 text-xs font-medium text-[#5C554E] transition-colors hover:border-[#C84B31]/50 hover:text-[#C84B31]"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share</span>
              </button>
            )}
          </div>
        )}
        </div>
      </div>

      {/* Tactile ticket-stub perforated divider */}
      <div className="relative flex items-center">
        <span className="absolute -left-2 h-4 w-4 rounded-full border-r border-[#E5DDD0] bg-[#FAF7F2]" />
        <div className="w-full border-t border-dashed border-[#D8CEBE]" />
        <span className="absolute -right-2 h-4 w-4 rounded-full border-l border-[#E5DDD0] bg-[#FAF7F2]" />
      </div>

      <div className="flex items-center justify-between gap-3 rounded-b-xl bg-[#FCFBF8] px-5 py-4">
        <div>
          <div className="flex items-baseline gap-1">
            <span className="font-mono text-xl font-semibold text-[#181615] tabular-nums">
              {formatCurrency(event.ticketPrice)}
            </span>
            <span className="text-xs text-[#5C554E]">/ seat</span>
          </div>
          <div className="mt-1.5">{getAvailabilityBadge()}</div>
        </div>

        {renderActionButton()}
      </div>
    </article>
  );
}
