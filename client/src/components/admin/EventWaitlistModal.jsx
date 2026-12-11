import { useEffect, useState } from 'react';
import { Users, AlertCircle } from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { waitlistApi } from '../../api/waitlistApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatShortDate } from '../../utils/formatters';

export default function EventWaitlistModal({ event, isOpen, onClose }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen || !event?._id) return;
    let active = true;

    const loadQueue = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await waitlistApi.getEventWaitlist(event._id);
        if (active) setEntries(data || []);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load waitlist queue'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadQueue();
    return () => {
      active = false;
    };
  }, [isOpen, event?._id]);

  if (!event) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Event Waitlist Queue"
      subtitle={`${event.eventCode} · ${event.name}`}
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-sm text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="h-28 animate-pulse rounded-lg bg-[#F2EDE4]" />
        ) : entries.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[#D8CEBE] px-4 py-8 text-center">
            <Users className="mx-auto h-6 w-6 text-[#8C837A]" />
            <p className="mt-2 text-sm font-medium text-[#181615]">No patrons waiting</p>
            <p className="text-xs text-[#5C554E]">
              Patrons appear here in FIFO order when they join the waitlist for a sold-out event.
            </p>
          </div>
        ) : (
          <div className="max-h-80 divide-y divide-[#E5DDD0] overflow-y-auto rounded-lg border border-[#E5DDD0]">
            {entries.map((entry, idx) => (
              <div key={entry._id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#C84B31] tabular-nums">
                      #{idx + 1}
                    </span>
                    <span className="text-sm font-semibold text-[#181615]">
                      {entry.user?.name || 'Patron'}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-[#5C554E]">{entry.user?.email}</p>
                  <p className="font-mono mt-0.5 text-[11px] text-[#8C837A]">
                    Joined {formatShortDate(entry.createdAt)}
                  </p>
                </div>

                <div className="text-right">
                  <StatusBadge tone={entry.status === 'notified' ? 'pine' : 'amber'}>
                    {entry.status === 'notified' ? 'Notified' : 'Waiting'}
                  </StatusBadge>
                  <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
                    {entry.ticketsRequested} {entry.ticketsRequested === 1 ? 'seat' : 'seats'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
