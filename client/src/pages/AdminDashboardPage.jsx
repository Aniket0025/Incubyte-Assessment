import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, BarChart3, CalendarRange, QrCode, Tag } from 'lucide-react';
import { eventApi } from '../api/eventApi';
import { analyticsApi } from '../api/analyticsApi';
import { extractErrorMessage } from '../api/axiosClient';
import { useWaitlist } from '../hooks/useWaitlist';
import AdminAnalyticsSection from '../components/admin/AdminAnalyticsSection';
import AdminCouponSection from '../components/admin/AdminCouponSection';
import AdminInventorySection from '../components/admin/AdminInventorySection';
import AdminSeatMapModal from '../components/admin/AdminSeatMapModal';
import EventFormModal from '../components/admin/EventFormModal';
import AddSeatsModal from '../components/admin/AddSeatsModal';
import EventWaitlistModal from '../components/admin/EventWaitlistModal';
import TicketVerifierPanel from '../components/admin/TicketVerifierPanel';
import Modal from '../components/common/Modal';
import Toast from '../components/common/Toast';

const VALID_TABS = new Set(['analytics', 'inventory', 'verifier', 'coupons']);

export default function AdminDashboardPage() {
  const { refreshWaitlistAndNotifications } = useWaitlist();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = VALID_TABS.has(tabParam) ? tabParam : 'analytics';
  const setActiveTab = (tab) => {
    setSearchParams(tab === 'analytics' ? {} : { tab });
  };

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const [seatsTarget, setSeatsTarget] = useState(null);
  const [seatsSubmitting, setSeatsSubmitting] = useState(false);
  const [seatsError, setSeatsError] = useState('');
  const [seatInspectTarget, setSeatInspectTarget] = useState(null);
  const [waitlistTarget, setWaitlistTarget] = useState(null);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState(null);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const data = await analyticsApi.getAdminAnalytics();
      setAnalytics(data);
    } catch (error) {
      setToast({
        type: 'error',
        message: extractErrorMessage(error, 'Failed to load analytics'),
      });
    } finally {
      setAnalyticsLoading(false);
    }
  }, []);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const data = await eventApi.getUpcoming({ includePast: true });
      setEvents(data);
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to load events') });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvents();
    loadAnalytics();
  }, [loadEvents, loadAnalytics]);

  const handleSaveEvent = async (payload) => {
    setFormError('');
    setFormSubmitting(true);
    try {
      if (editingEvent) {
        const updated = await eventApi.update(editingEvent._id, payload);
        setEvents((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
        setToast({ type: 'success', message: `Updated "${updated.name}".` });
      } else {
        const created = await eventApi.create(payload);
        setEvents((prev) => [created, ...prev]);
        setToast({ type: 'success', message: `Published "${created.name}" (${created.eventCode}).` });
      }
      setFormOpen(false);
      setEditingEvent(null);
      loadAnalytics();
    } catch (error) {
      setFormError(extractErrorMessage(error, 'Could not save event'));
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleAddSeats = async (eventId, seats) => {
    setSeatsError('');
    setSeatsSubmitting(true);
    try {
      const updated = await eventApi.addSeats(eventId, seats);
      setEvents((prev) => prev.map((e) => (e._id === updated._id ? updated : e)));
      await refreshWaitlistAndNotifications();
      loadAnalytics();
      setSeatsTarget(null);
      setToast({
        type: 'success',
        message: `Added ${seats} seats to ${updated.eventCode}. Eligible waitlisted patrons have been notified.`,
      });
    } catch (error) {
      setSeatsError(extractErrorMessage(error, 'Failed to add seats'));
    } finally {
      setSeatsSubmitting(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await eventApi.remove(deleteTarget._id);
      setEvents((prev) => prev.filter((e) => e._id !== deleteTarget._id));
      setDeleteTarget(null);
      loadAnalytics();
      setToast({ type: 'success', message: 'Event removed from box office.' });
    } catch (error) {
      setToast({ type: 'error', message: extractErrorMessage(error, 'Failed to delete event') });
    } finally {
      setDeleting(false);
    }
  };

  const TAB_HEADER = {
    analytics: {
      title: 'Box Office Analytics & Operations',
      subtitle: 'Monitor net revenue, seat occupancy, payment mix, and capacity alerts.',
    },
    inventory: {
      title: `Events & Inventory (${events.length})`,
      subtitle: 'Publish new shows, upload Cloudinary banners, replenish seats, and inspect waitlists.',
    },
    verifier: {
      title: 'Gate QR Verifier',
      subtitle: 'Scan or enter digital pass codes to verify authenticity and check patrons in.',
    },
    coupons: {
      title: 'Promo Coupons & Discounts',
      subtitle: 'Launch percentage or fixed promo codes, set caps, and monitor live redemptions.',
    },
  };
  const currentHeader = TAB_HEADER[activeTab] || TAB_HEADER.analytics;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-3.5 py-5 sm:space-y-8 sm:px-6 sm:py-8">
      <section className="flex flex-col justify-between gap-3 border-b border-[#E5DDD0] pb-5 sm:flex-row sm:items-end sm:gap-4 sm:pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#C84B31]">
            Admin Studio
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-semibold tracking-tight text-[#181615] sm:text-3xl">
            {currentHeader.title}
          </h1>
          <p className="mt-1 text-sm text-[#5C554E]">{currentHeader.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingEvent(null);
            setFormError('');
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 self-start rounded-lg bg-[#C84B31] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </button>
      </section>

      {/* Tablet Tab Strip (hidden on phones where MobileBottomNav handles navigation and lg+ where Navbar does) */}
      <div className="hidden gap-2 overflow-x-auto pb-2 md:flex lg:hidden">
        <button
          type="button"
          onClick={() => setActiveTab('analytics')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'analytics'
              ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
              : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
          }`}
        >
          <BarChart3 className="h-3.5 w-3.5" />
          Analytics
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('inventory')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'inventory'
              ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
              : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
          }`}
        >
          <CalendarRange className="h-3.5 w-3.5" />
          Inventory ({events.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('verifier')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'verifier'
              ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
              : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
          }`}
        >
          <QrCode className="h-3.5 w-3.5" />
          QR Verifier
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('coupons')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
            activeTab === 'coupons'
              ? 'border-[#181615] bg-[#181615] text-[#FAF7F2]'
              : 'border-[#D8CEBE] bg-white text-[#5C554E] hover:text-[#181615]'
          }`}
        >
          <Tag className="h-3.5 w-3.5" />
          Coupons
        </button>
      </div>

      {activeTab === 'analytics' && (
        <AdminAnalyticsSection
          analytics={analytics}
          loading={analyticsLoading}
          onRefresh={loadAnalytics}
          onQuickAddSeats={(alertEvent) => {
            const matched = events.find((e) => e._id === alertEvent.eventId) || {
              _id: alertEvent.eventId,
              eventCode: alertEvent.eventCode,
              name: alertEvent.name,
              seatsAvailable: alertEvent.seatsAvailable,
            };
            setSeatsError('');
            setSeatsTarget(matched);
          }}
          refreshing={analyticsLoading}
        />
      )}

      {activeTab === 'inventory' && (
        <AdminInventorySection
          events={events}
          loading={loading}
          onRefresh={loadEvents}
          onEdit={(event) => {
            setEditingEvent(event);
            setFormError('');
            setFormOpen(true);
          }}
          onAddSeats={(event) => {
            setSeatsError('');
            setSeatsTarget(event);
          }}
          onViewWaitlist={setWaitlistTarget}
          onInspectSeats={setSeatInspectTarget}
          onDelete={setDeleteTarget}
        />
      )}

      {activeTab === 'verifier' && (
        <TicketVerifierPanel
          events={events}
          onTicketVerified={() => {
            loadAnalytics();
          }}
        />
      )}

      {activeTab === 'coupons' && <AdminCouponSection events={events} onNotify={setToast} />}

      <EventFormModal
        key={editingEvent?._id || (formOpen ? 'create' : 'closed')}
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        initialEvent={editingEvent}
        onSubmit={handleSaveEvent}
        isSubmitting={formSubmitting}
        error={formError}
      />

      <AddSeatsModal
        key={seatsTarget?._id || 'closed'}
        event={seatsTarget}
        isOpen={Boolean(seatsTarget)}
        onClose={() => setSeatsTarget(null)}
        onConfirm={handleAddSeats}
        isSubmitting={seatsSubmitting}
        error={seatsError}
      />

      <EventWaitlistModal
        key={waitlistTarget?._id || 'admin-wl-closed'}
        event={waitlistTarget}
        isOpen={Boolean(waitlistTarget)}
        onClose={() => setWaitlistTarget(null)}
      />

      <AdminSeatMapModal
        key={seatInspectTarget?._id || 'admin-seatmap-closed'}
        event={seatInspectTarget}
        isOpen={Boolean(seatInspectTarget)}
        onClose={() => setSeatInspectTarget(null)}
        onAddSeats={(event) => {
          setSeatsError('');
          setSeatsTarget(event);
        }}
      />

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Event"
        subtitle={deleteTarget?.eventCode}
      >
        <p className="text-sm text-[#5C554E]">
          Permanently remove <strong className="text-[#181615]">{deleteTarget?.name}</strong>? This action cannot be undone.
        </p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="rounded-lg border border-[#D8CEBE] px-4 py-2 text-sm font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={handleDeleteEvent}
            className="rounded-lg bg-[#9E2A2B] px-4 py-2 text-sm font-semibold text-white hover:bg-[#822223] disabled:opacity-60"
          >
            {deleting ? 'Deleting...' : 'Delete Event'}
          </button>
        </div>
      </Modal>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
