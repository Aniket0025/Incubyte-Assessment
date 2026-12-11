import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, RefreshCw } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useEventActions } from '../hooks/useEventActions';
import EventCalendar from '../components/events/EventCalendar';
import EventActionModals from '../components/events/EventActionModals';

export default function CalendarPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const actions = useEventActions(setEvents);
  const { setToast } = actions;

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await eventApi.getUpcoming();
      setEvents(data);
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to load calendar events') });
    } finally {
      setLoading(false);
    }
  }, [setToast]);

  useEffect(() => {
    let cancelled = false;
    eventApi
      .getUpcoming()
      .then((data) => {
        if (!cancelled) {
          setEvents(data);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to load calendar events') });
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [setToast]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
      <section className="border-b border-[#E5DDD0] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
          Season Playbill & Schedule
        </p>
        <div className="mt-2 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-display flex items-center gap-2.5 text-3xl font-semibold tracking-tight text-[#181615] sm:text-4xl">
              <CalendarDays className="h-7 w-7 text-[#C84B31]" />
              Event Calendar
            </h1>
            <p className="mt-1.5 text-sm text-[#5C554E]">
              Browse performances by date, export invites to Google Calendar or .ICS, and book seats directly from any day&apos;s playbill.
            </p>
          </div>

          <button
            type="button"
            onClick={loadEvents}
            disabled={loading}
            className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#D8CEBE] bg-white px-3.5 py-2 text-xs font-semibold text-[#181615] transition-colors hover:bg-[#F2EDE4] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Schedule
          </button>
        </div>
      </section>

      <EventCalendar
        events={events}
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

      <EventActionModals actions={actions} />
    </div>
  );
}
