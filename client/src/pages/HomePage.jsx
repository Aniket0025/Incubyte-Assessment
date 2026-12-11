import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bookmark, CalendarDays, Heart, LayoutGrid } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useEventActions } from '../hooks/useEventActions';
import EventSearchFilter from '../components/events/EventSearchFilter';
import EventList from '../components/events/EventList';
import EventCalendar from '../components/events/EventCalendar';
import EventActionModals from '../components/events/EventActionModals';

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

  const actions = useEventActions(setEvents);
  const { setToast } = actions;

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
          onBook={actions.openBookingModal}
        />
      )}

      <EventActionModals actions={actions} />
    </div>
  );
}
