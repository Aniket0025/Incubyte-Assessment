import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, CalendarDays, Check, Copy, Heart, LayoutGrid, Share2, Sparkles, Tag, X } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { couponApi } from '../api/couponApi';
import { useAuth } from '../hooks/useAuth';
import { extractErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatEventDate, isSoldOut } from '../utils/formatters';
import { useEventActions } from '../hooks/useEventActions';
import EventSearchFilter from '../components/events/EventSearchFilter';
import EventList from '../components/events/EventList';
import EventCalendar from '../components/events/EventCalendar';
import EventActionModals from '../components/events/EventActionModals';
import EventBanner from '../components/events/EventBanner';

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
  const [displayMode, setDisplayMode] = useState('grid'); // 'grid' | 'calendar'
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeCoupons, setActiveCoupons] = useState([]);
  const [copiedCode, setCopiedCode] = useState('');
  const sharedEventParam = searchParams.get('event') || '';
  const { user, isAuthenticated } = useAuth();

  const actions = useEventActions(setEvents);
  const { setToast } = actions;

  const sharedEvent = useMemo(() => {
    if (!sharedEventParam) return null;
    return (
      events.find(
        (evt) => evt._id === sharedEventParam || evt.eventCode === sharedEventParam
      ) || null
    );
  }, [events, sharedEventParam]);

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
  }, [setToast]);

  useEffect(() => {
    fetchUpcoming();
  }, [fetchUpcoming]);

  useEffect(() => {
    if (!isAuthenticated || user?.role === 'admin') return undefined;
    let cancelled = false;
    couponApi
      .getActive()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setActiveCoupons(list.filter((c) => !c.exhaustedByUser));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.role]);

  const handleCopyPromo = (code) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    setTimeout(() => setCopiedCode((curr) => (curr === code ? '' : curr)), 1600);
  };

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

  const displayedEvents = useMemo(() => {
    if (savedView === 'wishlist') {
      return events.filter((evt) => actions.wishlistIds.has(evt._id));
    }
    if (savedView === 'favorites') {
      return events.filter((evt) => actions.favoriteIds.has(evt._id));
    }
    return events;
  }, [events, savedView, actions.wishlistIds, actions.favoriteIds]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3.5 py-5 sm:space-y-8 sm:px-6 sm:py-8">
      <section className="border-b border-[#E5DDD0] pb-5 sm:pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
          Live Box Office Schedule
        </p>
        <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-end sm:gap-4">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-[#181615] sm:text-4xl">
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

      {sharedEvent && (
        <section
          aria-label="Shared event spotlight"
          className="flex flex-col justify-between gap-4 rounded-xl border border-[#C84B31]/35 bg-[#FFF9F6] p-4 shadow-xs sm:flex-row sm:items-center sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="hidden w-24 shrink-0 sm:block">
              <EventBanner
                event={sharedEvent}
                heightClass="h-16"
                roundedClass="rounded-lg"
                showCategoryOverlay={false}
                compact
              />
            </div>
            <div className="min-w-0 space-y-1">
              <span className="font-mono inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#C84B31]">
                <Sparkles className="h-3.5 w-3.5" />
                Shared Invitation · {sharedEvent.eventCode}
              </span>
              <h2 className="font-display truncate text-xl font-semibold text-[#181615]">
                {sharedEvent.name}
              </h2>
              <p className="font-mono text-xs text-[#5C554E] tabular-nums">
                {formatEventDate(sharedEvent.dateTime)} &middot; {sharedEvent.venue} &middot;{' '}
                {formatCurrency(sharedEvent.ticketPrice)} / seat
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!isSoldOut(sharedEvent.seatsAvailable) ? (
              <button
                type="button"
                onClick={() => actions.openBookingModal(sharedEvent)}
                className="rounded-lg bg-[#C84B31] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A83B24]"
              >
                Book Seats
              </button>
            ) : (
              <button
                type="button"
                onClick={() => actions.openWaitlistModal(sharedEvent)}
                className="rounded-lg bg-[#181615] px-4 py-2 text-xs font-semibold text-[#FAF7F2] hover:bg-[#B87314]"
              >
                Join Waitlist
              </button>
            )}
            <button
              type="button"
              onClick={() => actions.setShareTarget(sharedEvent)}
              className="inline-flex items-center gap-1 rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4]"
            >
              <Share2 className="h-3.5 w-3.5" />
              Share
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({})}
              aria-label="Dismiss shared event"
              className="rounded-lg p-1.5 text-[#5C554E] hover:bg-[#F2EDE4] hover:text-[#181615]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {isAuthenticated && user?.role !== 'admin' && activeCoupons.length > 0 && (
        <section
          aria-label="Active promo coupons"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] px-4 py-3"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#181615]">
            <Tag className="h-3.5 w-3.5 text-[#C84B31]" />
            <span>Active Box Office Offers</span>
            <span className="hidden text-[#5C554E] sm:inline">
              &middot; Click a code to copy &amp; apply at checkout
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {activeCoupons.slice(0, 4).map((coupon) => (
              <button
                key={coupon._id || coupon.code}
                type="button"
                onClick={() => handleCopyPromo(coupon.code)}
                title={coupon.description || `Copy promo ${coupon.code}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#C84B31]/35 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-[#181615] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
              >
                <span className="font-bold text-[#C84B31]">{coupon.code}</span>
                <span className="text-[#5C554E]">
                  {coupon.discountType === 'percentage'
                    ? `${coupon.discountValue}% off`
                    : `${formatCurrency(coupon.discountValue)} off`}
                </span>
                {copiedCode === coupon.code ? (
                  <Check className="h-3 w-3 text-[#1E4D3B]" />
                ) : (
                  <Copy className="h-3 w-3 text-[#8C837A]" />
                )}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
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
            Wishlisted ({events.filter((e) => actions.wishlistIds.has(e._id)).length})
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
            Favorites ({events.filter((e) => actions.favoriteIds.has(e._id)).length})
          </button>
        </div>

        <div
          className="inline-flex rounded-lg border border-[#D8CEBE] bg-white p-1"
          role="group"
          aria-label="Schedule display mode"
        >
          <button
            type="button"
            onClick={() => setDisplayMode('grid')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              displayMode === 'grid'
                ? 'bg-[#181615] text-[#FAF7F2]'
                : 'text-[#5C554E] hover:text-[#181615]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Cards
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('calendar')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              displayMode === 'calendar'
                ? 'bg-[#C84B31] text-white'
                : 'text-[#5C554E] hover:text-[#C84B31]'
            }`}
          >
            <CalendarDays className="h-3.5 w-3.5" />
            Calendar
          </button>
        </div>
      </div>

      {displayMode === 'calendar' ? (
        <EventCalendar
          events={displayedEvents}
          loading={loading}
          favoriteIds={actions.favoriteIds}
          wishlistIds={actions.wishlistIds}
          waitlistByEventId={actions.waitlistByEventId}
          onToggleFavorite={actions.handleToggleFavorite}
          onToggleWishlist={actions.handleToggleWishlist}
          onOpenReviews={actions.setReviewTarget}
          onJoinWaitlist={actions.openWaitlistModal}
          onLeaveWaitlist={actions.handleLeaveWaitlist}
          onShare={actions.setShareTarget}
          onBook={actions.openBookingModal}
        />
      ) : (
        <EventList
          events={displayedEvents}
          loading={loading}
          favoriteIds={actions.favoriteIds}
          wishlistIds={actions.wishlistIds}
          waitlistByEventId={actions.waitlistByEventId}
          onToggleFavorite={actions.handleToggleFavorite}
          onToggleWishlist={actions.handleToggleWishlist}
          onOpenReviews={actions.setReviewTarget}
          onJoinWaitlist={actions.openWaitlistModal}
          onLeaveWaitlist={actions.handleLeaveWaitlist}
          onShare={actions.setShareTarget}
          onBook={actions.openBookingModal}
        />
      )}

      <EventActionModals actions={actions} />
    </div>
  );
}
