import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, PlusCircle } from 'lucide-react';
import Modal from '../common/Modal';
import SeatMapSelector from '../events/SeatMapSelector';
import { eventApi } from '../../api/eventApi';
import { extractErrorMessage } from '../../api/axiosClient';

export default function AdminSeatMapModal({ event, isOpen, onClose, onAddSeats }) {
  const [seatMap, setSeatMap] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const eventId = event?._id;

  const loadMap = useCallback(async () => {
    if (!eventId) return;
    setLoading(true);
    setError('');
    try {
      const data = await eventApi.getSeatMap(eventId);
      setSeatMap(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load seat map'));
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    if (!isOpen || !eventId) return undefined;
    let cancelled = false;
    eventApi
      .getSeatMap(eventId)
      .then((data) => {
        if (!cancelled) {
          setSeatMap(data);
          setError('');
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(extractErrorMessage(err, 'Failed to load seat map'));
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, eventId]);

  if (!event) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Live Seat Inventory Map"
      subtitle={`${event.eventCode} · ${event.name}`}
    >
      <div className="space-y-4">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-xs text-[#9E2A2B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {seatMap ? (
          <>
            <div className="grid grid-cols-3 gap-2 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2] p-3 text-center">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5C554E]">
                  Capacity
                </span>
                <span className="font-mono text-base font-semibold text-[#181615] tabular-nums">
                  {seatMap.totalSeats}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5C554E]">
                  Booked
                </span>
                <span className="font-mono text-base font-semibold text-[#C84B31] tabular-nums">
                  {seatMap.bookedSeats?.length || 0}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5C554E]">
                  Available
                </span>
                <span className="font-mono text-base font-semibold text-[#1E4D3B] tabular-nums">
                  {seatMap.seatsAvailable}
                </span>
              </div>
            </div>

            <SeatMapSelector
              seats={seatMap.seats || []}
              selectedSeats={[]}
              onToggleSeat={() => {}}
              onRefresh={loadMap}
              isRefreshing={loading}
            />
          </>
        ) : (
          <div className="h-44 animate-pulse rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
        )}

        <div className="flex items-center justify-between gap-3 border-t border-[#E5DDD0] pt-3">
          {onAddSeats && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAddSeats(event);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1E4D3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173D2F]"
            >
              <PlusCircle className="h-3.5 w-3.5" />
              Add More Seats
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto rounded-lg border border-[#D8CEBE] px-4 py-2 text-xs font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
          >
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
