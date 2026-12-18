import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Minus, Plus, AlertCircle, Grid3X3, Hash, ArrowRight, Share2 } from 'lucide-react';
import Modal from '../common/Modal';
import EventBanner from './EventBanner';
import SeatMapSelector from './SeatMapSelector';
import PaymentCheckoutStep from './PaymentCheckoutStep';
import { eventApi } from '../../api/eventApi';
import { paymentApi } from '../../api/paymentApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatCurrency, formatEventDate } from '../../utils/formatters';

const MAX_TICKETS_PER_BOOKING = 5;

export default function BookTicketModal({
  event,
  isOpen,
  onClose,
  onConfirm,
  isSubmitting,
  error,
  enablePayment = false,
  onShare = null,
}) {
  const [tickets, setTickets] = useState(1);
  const [mode, setMode] = useState('quantity'); // 'quantity' | 'map'
  const [step, setStep] = useState('select'); // 'select' | 'payment'
  const [seatMap, setSeatMap] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [paymentError, setPaymentError] = useState('');
  const [seatNotice, setSeatNotice] = useState('');
  const [isRefreshingSeats, setIsRefreshingSeats] = useState(false);

  const eventId = event?._id;
  const mountedRef = useRef(true);
  const selectedSeatsRef = useRef([]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    selectedSeatsRef.current = selectedSeats;
  }, [selectedSeats]);

  const applySeatMapData = useCallback((data, { switchToMap = false } = {}) => {
    if (!mountedRef.current || !Array.isArray(data?.seats) || data.seats.length === 0) {
      return;
    }
    setSeatMap(data);
    if (switchToMap) {
      setMode('map');
    }

    const latestBooked = new Set(
      data.seats.filter((s) => s.status === 'booked').map((s) => s.seatNumber)
    );
    const conflicts = selectedSeatsRef.current.filter((s) => latestBooked.has(s));
    if (conflicts.length > 0) {
      setSeatNotice(`Seat(s) ${conflicts.join(', ')} were already booked and deselected.`);
      setSelectedSeats((prev) => prev.filter((s) => !latestBooked.has(s)));
    }
  }, []);

  const syncSeatMap = useCallback(
    async ({ switchToMap = false } = {}) => {
      if (!eventId) return;
      try {
        const data = await eventApi.getSeatMap(eventId);
        applySeatMapData(data, { switchToMap });
      } catch {
        // Fallback smoothly to quantity mode if seat map is unavailable
      }
    },
    [eventId, applySeatMapData]
  );

  useEffect(() => {
    if (!isOpen || !eventId) return undefined;
    let cancelled = false;

    eventApi
      .getSeatMap(eventId)
      .then((data) => {
        if (!cancelled) {
          applySeatMapData(data, { switchToMap: true });
        }
      })
      .catch(() => {
        // Fallback smoothly to quantity mode if seat map is unavailable
      });

    if (step !== 'select') {
      return () => {
        cancelled = true;
      };
    }

    const intervalId = setInterval(() => {
      syncSeatMap();
    }, 5000);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [isOpen, eventId, step, applySeatMapData, syncSeatMap]);

  const bookedSeatSet = useMemo(
    () =>
      new Set(
        (seatMap?.seats || []).filter((s) => s.status === 'booked').map((s) => s.seatNumber)
      ),
    [seatMap]
  );

  if (!event) return null;

  const maxSeats = Math.min(MAX_TICKETS_PER_BOOKING, Math.max(1, event.seatsAvailable || 1));
  const activeCount = mode === 'map' ? selectedSeats.length : tickets;
  const totalPrice = event.ticketPrice * activeCount;

  const handleRefreshSeats = async () => {
    setIsRefreshingSeats(true);
    await syncSeatMap();
    if (mountedRef.current) {
      setIsRefreshingSeats(false);
    }
  };

  const handleToggleSeat = (seatNumber) => {
    if (bookedSeatSet.has(seatNumber)) {
      setSeatNotice(`Seat ${seatNumber} is already booked and cannot be selected.`);
      return;
    }
    if (!selectedSeats.includes(seatNumber) && selectedSeats.length >= MAX_TICKETS_PER_BOOKING) {
      setSeatNotice(`You can select up to ${MAX_TICKETS_PER_BOOKING} seats per booking.`);
      return;
    }
    setSeatNotice('');
    setSelectedSeats((prev) =>
      prev.includes(seatNumber) ? prev.filter((s) => s !== seatNumber) : [...prev, seatNumber]
    );
  };

  const handleStepOneSubmit = (e) => {
    e.preventDefault();
    if (mode === 'map' && selectedSeats.length === 0) return;

    if (enablePayment) {
      setPaymentError('');
      setStep('payment');
      return;
    }

    if (mode === 'map') {
      onConfirm(event._id, selectedSeats.length, selectedSeats);
      return;
    }
    onConfirm(event._id, tickets);
  };

  const handleSimulatePaymentAndBook = async (paymentPayload) => {
    setPaymentError('');
    setPaymentProcessing(true);
    try {
      const payment = await paymentApi.simulatePayment(paymentPayload);
      const seatArg = mode === 'map' ? selectedSeats : undefined;
      await onConfirm(
        event._id,
        activeCount,
        seatArg,
        payment._id,
        payment,
        paymentPayload.couponCode
      );
    } catch (err) {
      setPaymentError(extractErrorMessage(err, 'Payment could not be completed'));
      await syncSeatMap();
    } finally {
      setPaymentProcessing(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={step === 'payment' ? 'Simulated Checkout' : 'Reserve Tickets'}
      subtitle={`${event.eventCode} · ${event.venue}`}
    >
      {step === 'payment' ? (
        <PaymentCheckoutStep
          event={event}
          ticketCount={activeCount}
          selectedSeats={mode === 'map' ? selectedSeats : []}
          onBack={() => {
            setPaymentError('');
            setStep('select');
            syncSeatMap();
          }}
          onPay={handleSimulatePaymentAndBook}
          isProcessing={paymentProcessing || isSubmitting}
          error={paymentError || error}
        />
      ) : (
        <form onSubmit={handleStepOneSubmit} className="space-y-4">
          {(error || seatNotice) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2.5 text-sm text-[#9E2A2B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error || seatNotice}</span>
            </div>
          )}

          <div className="overflow-hidden rounded-lg border border-[#E5DDD0] bg-[#FAF7F2]">
            <EventBanner
              event={event}
              heightClass="h-24"
              roundedClass="rounded-none"
              showCategoryOverlay={false}
            />
            <div className="p-3.5">
              <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#181615]">{event.name}</h3>
                <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
                  {formatEventDate(event.dateTime)}
                </p>
              </div>
              {onShare && (
                <button
                  type="button"
                  onClick={() => onShare(event)}
                  aria-label={`Share ${event.name}`}
                  title="Share event"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5DDD0] bg-white text-[#5C554E] transition-colors hover:border-[#C84B31] hover:text-[#C84B31]"
                >
                  <Share2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-[#D8CEBE] pt-2.5 text-xs">
              <span className="text-[#5C554E]">Available seats</span>
              <span className="font-mono font-semibold text-[#1E4D3B] tabular-nums">
                {seatMap ? seatMap.seatsAvailable : event.seatsAvailable}
              </span>
            </div>
            </div>
          </div>

          {seatMap && (
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] p-1">
              <button
                type="button"
                onClick={() => setMode('map')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'map'
                    ? 'bg-[#181615] text-[#FAF7F2]'
                    : 'text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                <Grid3X3 className="h-3.5 w-3.5" />
                Pick Seats on Map
              </button>
              <button
                type="button"
                onClick={() => setMode('quantity')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition-colors ${
                  mode === 'quantity'
                    ? 'bg-[#181615] text-[#FAF7F2]'
                    : 'text-[#5C554E] hover:text-[#181615]'
                }`}
              >
                <Hash className="h-3.5 w-3.5" />
                Quick Quantity
              </button>
            </div>
          )}

          {mode === 'map' && seatMap ? (
            <SeatMapSelector
              seats={seatMap.seats}
              selectedSeats={selectedSeats}
              onToggleSeat={handleToggleSeat}
              onRefresh={handleRefreshSeats}
              isRefreshing={isRefreshingSeats}
            />
          ) : (
            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ticket-count"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#5C554E]"
                >
                  Number of Tickets
                </label>
                <span className="font-mono text-[11px] text-[#5C554E]">
                  Max {MAX_TICKETS_PER_BOOKING} per booking
                </span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                  disabled={tickets <= 1}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8CEBE] bg-white text-[#181615] hover:bg-[#F2EDE4] disabled:opacity-40"
                  aria-label="Decrease ticket count"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="ticket-count"
                  type="number"
                  min={1}
                  max={maxSeats}
                  step={1}
                  value={tickets}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (!Number.isNaN(parsed)) {
                      setTickets(Math.min(maxSeats, Math.max(1, parsed)));
                    }
                  }}
                  className="font-mono h-10 w-24 rounded-lg border border-[#D8CEBE] bg-white text-center text-base font-semibold tabular-nums text-[#181615] focus:border-[#C84B31] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                  disabled={tickets >= maxSeats}
                  className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#D8CEBE] bg-white text-[#181615] hover:bg-[#F2EDE4] disabled:opacity-40"
                  aria-label="Increase ticket count"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg bg-[#F2EDE4] px-4 py-3">
            <div>
              <p className="text-xs font-medium text-[#5C554E]">Total Amount</p>
              <p className="font-mono text-xs text-[#5C554E] tabular-nums">
                {activeCount} &times; {formatCurrency(event.ticketPrice)}
              </p>
            </div>
            <span className="font-mono text-2xl font-semibold text-[#181615] tabular-nums">
              {formatCurrency(totalPrice)}
            </span>
          </div>

          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D8CEBE] px-4 py-2 text-sm font-semibold text-[#5C554E] hover:bg-[#F2EDE4]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (mode === 'map' && selectedSeats.length === 0)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B31] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#A83B24] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {enablePayment ? (
                <>
                  Continue to Payment
                  <ArrowRight className="h-4 w-4" />
                </>
              ) : isSubmitting ? (
                'Confirming...'
              ) : (
                'Confirm Booking'
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
