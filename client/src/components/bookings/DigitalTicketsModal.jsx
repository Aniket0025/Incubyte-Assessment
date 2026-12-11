import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Printer,
  QrCode,
  AlertCircle,
  Maximize2,
  Share2,
  X,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import { ticketApi } from '../../api/ticketApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatEventDate } from '../../utils/formatters';

const STATUS_STYLE = {
  valid: { tone: 'pine', label: 'Valid Pass' },
  checked_in: { tone: 'ink', label: 'Checked In' },
  cancelled: { tone: 'crimson', label: 'Cancelled' },
};

export default function DigitalTicketsModal({ booking, isOpen, onClose, onShare = null }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [expandedIndex, setExpandedIndex] = useState(null);

  useEffect(() => {
    if (!isOpen || !booking?._id) return undefined;
    let active = true;

    const loadTickets = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await ticketApi.getBookingTickets(booking._id);
        if (active) setTickets(data || []);
      } catch (err) {
        if (active) setError(extractErrorMessage(err, 'Failed to load digital tickets'));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadTickets();
    return () => {
      active = false;
    };
  }, [isOpen, booking?._id]);

  if (!booking) return null;

  const handleCopy = async (ticketId, value) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(ticketId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard API may be restricted in non-HTTPS environments
    }
  };

  const expandedTicket =
    expandedIndex !== null && tickets[expandedIndex] ? tickets[expandedIndex] : null;
  const expandedEvent = expandedTicket ? expandedTicket.event || booking.event : null;
  const expandedStatus = expandedTicket
    ? STATUS_STYLE[expandedTicket.status] || STATUS_STYLE.valid
    : null;

  const handleModalClose = () => {
    if (expandedTicket) {
      setExpandedIndex(null);
      return;
    }
    setExpandedIndex(null);
    onClose();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={handleModalClose}
        title="Digital Box Office Passes"
        subtitle={`${booking.event?.eventCode || ''} · ${booking.event?.name || ''}`}
      >
      <div className="max-h-[75vh] space-y-4 overflow-y-auto pr-1">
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
          <div className="h-44 animate-pulse rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />
        ) : tickets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#D8CEBE] px-4 py-8 text-center">
            <QrCode className="mx-auto h-7 w-7 text-[#8C837A]" />
            <p className="mt-2 text-sm font-medium text-[#181615]">
              No digital passes found for this booking.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#5C554E]">
              <span className="font-mono tabular-nums">
                {tickets.length} {tickets.length === 1 ? 'digital pass' : 'digital passes'} issued
              </span>
              <div className="flex items-center gap-2">
                {onShare && (
                  <button
                    type="button"
                    onClick={onShare}
                    aria-label="Share event"
                    className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2.5 py-1 font-semibold text-[#181615] hover:border-[#C84B31] hover:text-[#C84B31]"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Share Event
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D8CEBE] bg-white px-2.5 py-1 font-semibold text-[#181615] hover:bg-[#F2EDE4]"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print Passes
                </button>
              </div>
            </div>

            <div className="space-y-4">
              {tickets.map((ticket, index) => {
                const statusInfo = STATUS_STYLE[ticket.status] || STATUS_STYLE.valid;
                const event = ticket.event || booking.event;

                return (
                  <article
                    key={ticket._id || ticket.ticketCode}
                    className="overflow-hidden rounded-xl border border-[#E5DDD0] bg-white shadow-xs"
                  >
                    <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge tone={statusInfo.tone}>{statusInfo.label}</StatusBadge>
                          <span className="font-mono text-xs text-[#5C554E]">
                            Pass {index + 1} of {tickets.length}
                          </span>
                        </div>

                        <h3 className="font-display text-lg font-semibold text-[#181615]">
                          {event?.name}
                        </h3>

                        <p className="font-mono text-xs text-[#5C554E] tabular-nums">
                          {formatEventDate(event?.dateTime)}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <div>
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
                              Seat
                            </span>
                            <span className="font-mono text-sm font-semibold text-[#181615]">
                              {ticket.seatNumber || 'General'}
                            </span>
                          </div>
                          <div className="border-l border-[#E5DDD0] pl-3">
                            <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
                              Pass Code
                            </span>
                            <span className="font-mono text-sm font-semibold text-[#C84B31]">
                              {ticket.ticketCode}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => handleCopy(ticket._id, ticket.ticketCode)}
                            className="inline-flex items-center gap-1 rounded border border-[#D8CEBE] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#181615] hover:bg-[#F2EDE4]"
                          >
                            {copiedId === ticket._id ? (
                              <>
                                <Check className="h-3 w-3 text-[#1E4D3B]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-3 w-3" />
                                Copy Code
                              </>
                            )}
                          </button>

                          <a
                            href={ticket.qrCodeDataUrl}
                            download={`${ticket.ticketCode}.png`}
                            className="inline-flex items-center gap-1 rounded border border-[#D8CEBE] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#181615] hover:bg-[#F2EDE4]"
                          >
                            <Download className="h-3 w-3" />
                            Save QR
                          </a>

                          {onShare && (
                            <button
                              type="button"
                              onClick={onShare}
                              aria-label={`Share ${event?.name || 'event'} pass`}
                              className="inline-flex items-center gap-1 rounded border border-[#D8CEBE] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#181615] hover:border-[#C84B31] hover:text-[#C84B31]"
                            >
                              <Share2 className="h-3 w-3" />
                              Share
                            </button>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setExpandedIndex(index)}
                        aria-label={`Expand QR code for ${ticket.ticketCode}`}
                        title="Click to enlarge QR code for gate scanning"
                        className="group flex shrink-0 cursor-pointer flex-col items-center rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] p-2.5 transition-all hover:border-[#C84B31] hover:bg-white focus:outline-none focus:ring-2 focus:ring-[#C84B31]"
                      >
                        <img
                          src={ticket.qrCodeDataUrl}
                          alt={`QR code for ${ticket.ticketCode}`}
                          className="qr-quiet-zone h-32 w-32 rounded bg-white p-1.5 transition-transform group-hover:scale-[1.02]"
                        />
                        <span className="font-mono mt-1.5 inline-flex items-center gap-1 text-[10px] text-[#5C554E] group-hover:text-[#C84B31]">
                          <Maximize2 className="h-2.5 w-2.5" />
                          TAP TO ENLARGE
                        </span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>
    </Modal>

      {isOpen && expandedTicket && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Full screen QR code for ${expandedTicket.ticketCode}`}
          onClick={() => setExpandedIndex(null)}
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-[#181615]/95 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[94dvh] w-full max-w-md flex-col items-center overflow-y-auto rounded-2xl border border-[#E5DDD0] bg-[#FAF7F2] p-5 text-center shadow-2xl sm:p-6"
          >
            <button
              type="button"
              onClick={() => setExpandedIndex(null)}
              aria-label="Close full screen QR"
              className="absolute right-4 top-4 rounded-full border border-[#D8CEBE] bg-white p-2 text-[#181615] transition-colors hover:bg-[#F2EDE4]"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
              <StatusBadge tone={expandedStatus.tone}>{expandedStatus.label}</StatusBadge>
              <span className="font-mono text-xs text-[#5C554E]">
                Pass {expandedIndex + 1} of {tickets.length}
              </span>
            </div>

            <h3 className="font-display text-xl font-semibold text-[#181615]">
              {expandedEvent?.name}
            </h3>
            <p className="font-mono mt-1 text-xs text-[#5C554E] tabular-nums">
              {formatEventDate(expandedEvent?.dateTime)}
            </p>

            {/* High-contrast white quiet-zone container optimized for gate QR scanners */}
            <div className="qr-quiet-zone my-5 rounded-2xl border border-[#E5DDD0] bg-white p-5 shadow-inner">
              <img
                src={expandedTicket.qrCodeDataUrl}
                alt={`Full screen QR code for ${expandedTicket.ticketCode}`}
                className="qr-quiet-zone mx-auto h-64 w-64 max-h-[55vh] max-w-[75vw] object-contain sm:h-72 sm:w-72"
              />
            </div>

            <div className="flex w-full items-center justify-center gap-6 rounded-xl border border-[#E5DDD0] bg-white px-4 py-3">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
                  Seat
                </span>
                <span className="font-mono text-base font-bold text-[#181615]">
                  {expandedTicket.seatNumber || 'General'}
                </span>
              </div>
              <div className="h-8 w-px bg-[#E5DDD0]" />
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#8C837A]">
                  Pass Code
                </span>
                <span className="font-mono text-base font-bold text-[#C84B31]">
                  {expandedTicket.ticketCode}
                </span>
              </div>
            </div>

            {tickets.length > 1 && (
              <div className="mt-4 flex w-full items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setExpandedIndex((prev) => (prev - 1 + tickets.length) % tickets.length)
                  }
                  aria-label="Previous pass QR"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous Pass
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedIndex((prev) => (prev + 1) % tickets.length)}
                  aria-label="Next pass QR"
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#181615] hover:bg-[#F2EDE4]"
                >
                  Next Pass
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <p className="font-mono mt-3 text-[11px] uppercase tracking-wider text-[#5C554E]">
              Hold steady &middot; Present at venue gate scanner
            </p>
          </div>
        </div>
      )}
    </>
  );
}
