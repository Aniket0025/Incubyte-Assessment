import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import { formatEventDate } from '../../utils/formatters';

export default function GateSeatMap({
  gateMap,
  loading = false,
  highlightedSeat = null,
  onRefresh,
  onQuickVerifyCode,
  verifying = false,
}) {
  const [selectedSeatNumber, setSelectedSeatNumber] = useState(null);

  const rows = useMemo(() => {
    const grouped = new Map();
    for (const seat of gateMap?.seats || []) {
      if (!grouped.has(seat.row)) grouped.set(seat.row, []);
      grouped.get(seat.row).push(seat);
    }
    return Array.from(grouped.entries());
  }, [gateMap?.seats]);

  const activeSeatNumber = highlightedSeat || selectedSeatNumber;
  const inspectedSeat = useMemo(
    () => (gateMap?.seats || []).find((s) => s.seatNumber === activeSeatNumber) || null,
    [gateMap?.seats, activeSeatNumber]
  );

  if (loading && !gateMap) {
    return <div className="h-64 animate-pulse rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]" />;
  }

  if (!gateMap) {
    return (
      <div className="rounded-xl border border-dashed border-[#D8CEBE] bg-[#FAF7F2] px-4 py-10 text-center text-xs text-[#5C554E]">
        Select an event above to inspect verified, pending, and unsold seats on the gate map.
      </div>
    );
  }

  const cancelledTickets = gateMap.cancelledTickets || [];

  return (
    <div className="space-y-4">
      {/* Live Verification Counters */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <div className="rounded-lg border border-[#1E4D3B]/30 bg-[#EFF7F3] px-3 py-2">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#1E4D3B]">
            Verified
          </span>
          <span className="font-mono text-lg font-bold text-[#1E4D3B] tabular-nums">
            {gateMap.verifiedCount}
          </span>
        </div>
        <div className="rounded-lg border border-[#B87314]/35 bg-[#FFF8EB] px-3 py-2">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#965B0A]">
            Pending Entry
          </span>
          <span className="font-mono text-lg font-bold text-[#965B0A] tabular-nums">
            {gateMap.pendingCount}
          </span>
        </div>
        <div className="rounded-lg border border-[#D8CEBE] bg-[#F2EDE4] px-3 py-2">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Unsold (Fake if Claimed)
          </span>
          <span className="font-mono text-lg font-bold text-[#181615] tabular-nums">
            {gateMap.availableCount}
          </span>
        </div>
        <div className="rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2">
          <span className="block text-[10px] font-semibold uppercase tracking-wider text-[#9E2A2B]">
            Void / Cancelled
          </span>
          <span className="font-mono text-lg font-bold text-[#9E2A2B] tabular-nums">
            {gateMap.cancelledCount}
          </span>
        </div>
      </div>

      {/* Legend + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5C554E]">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-[#1E4D3B]" />
            Verified (Checked In)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#B87314] bg-[#FFF8EB]" />
            Booked · Pending
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-[#D8CEBE] bg-white" />
            Unsold / Available
          </span>
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded border border-[#D8CEBE] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#181615] hover:bg-[#F2EDE4] disabled:opacity-50"
          >
            <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} />
            Sync Map
          </button>
        )}
      </div>

      {/* Interactive Seat Grid */}
      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D8CEBE] bg-[#FAF7F2] px-4 py-6 text-center text-xs text-[#5C554E]">
          No numbered seats configured for this event.
        </div>
      ) : (
        <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]/80 p-3">
          {rows.map(([rowLabel, rowSeats]) => (
            <div key={rowLabel} className="flex items-center gap-2">
              <span className="font-mono w-5 shrink-0 text-center text-[11px] font-semibold text-[#5C554E]">
                {rowLabel}
              </span>
              <div className="grid flex-1 grid-cols-5 gap-1.5 sm:grid-cols-10">
                {rowSeats.map((seat) => {
                  const isVerified = seat.gateStatus === 'verified';
                  const isPending =
                    seat.gateStatus === 'pending' || seat.gateStatus === 'booked_unissued';
                  const isHighlighted = seat.seatNumber === activeSeatNumber;

                  return (
                    <button
                      key={seat.seatNumber}
                      type="button"
                      onClick={() => setSelectedSeatNumber(seat.seatNumber)}
                      aria-label={`Gate seat ${seat.seatNumber} (${seat.gateStatus})`}
                      title={
                        isVerified
                          ? `${seat.seatNumber} · Verified (${seat.ticket?.holderName || ''})`
                          : isPending
                            ? `${seat.seatNumber} · Booked & Pending Entry (${seat.ticket?.holderName || ''})`
                            : `${seat.seatNumber} · Unsold / No valid ticket issued`
                      }
                      className={`font-mono h-9 rounded border text-[10px] font-semibold tabular-nums transition-all sm:h-7 ${
                        isHighlighted ? 'ring-2 ring-[#C84B31] ring-offset-1' : ''
                      } ${
                        isVerified
                          ? 'border-[#1E4D3B] bg-[#1E4D3B] text-white'
                          : isPending
                            ? 'border-[#B87314]/60 bg-[#FFF8EB] text-[#965B0A] hover:border-[#B87314]'
                            : 'border-[#E5DDD0] bg-white text-[#8C837A] hover:border-[#9E2A2B]/40'
                      }`}
                    >
                      {seat.seatNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Selected Seat Verification Inspector */}
      {inspectedSeat && (
        <div
          className={`rounded-xl border p-3.5 ${
            inspectedSeat.gateStatus === 'verified'
              ? 'border-[#1E4D3B]/35 bg-[#EFF7F3]'
              : inspectedSeat.gateStatus === 'pending' ||
                  inspectedSeat.gateStatus === 'booked_unissued'
                ? 'border-[#B87314]/40 bg-[#FFF8EB]'
                : 'border-[#9E2A2B]/35 bg-[#FFF8F8]'
          }`}
        >
          {inspectedSeat.gateStatus === 'verified' && inspectedSeat.ticket ? (
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="space-y-0.5 text-xs">
                <p className="inline-flex items-center gap-1.5 font-semibold text-[#1E4D3B]">
                  <CheckCircle2 className="h-4 w-4" />
                  Seat {inspectedSeat.seatNumber} &mdash; Verified &amp; Checked In
                </p>
                <p className="text-[#181615]">
                  Holder: <strong>{inspectedSeat.ticket.holderName}</strong> ({inspectedSeat.ticket.holderEmail})
                </p>
                <p className="font-mono text-[11px] text-[#5C554E]">
                  Pass {inspectedSeat.ticket.ticketCode} &middot;{' '}
                  {inspectedSeat.ticket.checkedInAt
                    ? formatEventDate(inspectedSeat.ticket.checkedInAt)
                    : 'Checked in'}
                </p>
              </div>
              <StatusBadge tone="pine" mono>
                GENUINE · IN
              </StatusBadge>
            </div>
          ) : inspectedSeat.gateStatus === 'pending' && inspectedSeat.ticket ? (
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="space-y-0.5 text-xs">
                <p className="inline-flex items-center gap-1.5 font-semibold text-[#965B0A]">
                  <Clock className="h-4 w-4" />
                  Seat {inspectedSeat.seatNumber} &mdash; Booked Pass Pending Gate Entry
                </p>
                <p className="text-[#181615]">
                  Holder: <strong>{inspectedSeat.ticket.holderName}</strong> ({inspectedSeat.ticket.holderEmail})
                </p>
                <p className="font-mono text-[11px] text-[#5C554E]">
                  Pass Code: {inspectedSeat.ticket.ticketCode}
                </p>
              </div>
              {onQuickVerifyCode && (
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => onQuickVerifyCode(inspectedSeat.ticket.ticketCode)}
                  className="shrink-0 rounded-lg bg-[#1E4D3B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173D2F] disabled:opacity-60"
                >
                  {verifying ? 'Checking in...' : `Verify Seat ${inspectedSeat.seatNumber}`}
                </button>
              )}
            </div>
          ) : (
            <div className="flex items-start gap-2 text-xs text-[#9E2A2B]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="font-semibold">
                  Seat {inspectedSeat.seatNumber} &mdash; Unsold / No Valid Pass Issued
                </p>
                <p className="mt-0.5">
                  This seat is currently open in Box Office inventory. Any ticket claiming Seat{' '}
                  <strong>{inspectedSeat.seatNumber}</strong> is fake, altered, or voided.
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Voided / Cancelled Passes Warning List */}
      {cancelledTickets.length > 0 && (
        <div className="rounded-lg border border-dashed border-[#9E2A2B]/35 bg-[#FFF8F8]/70 p-3">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#9E2A2B]">
            <AlertTriangle className="h-3.5 w-3.5" />
            Voided / Cancelled Passes ({cancelledTickets.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {cancelledTickets.slice(0, 8).map((ct) => (
              <span
                key={ct.ticketId}
                className="font-mono rounded border border-[#9E2A2B]/25 bg-white px-2 py-0.5 text-[10px] text-[#9E2A2B] line-through"
                title={`Cancelled pass for ${ct.holderName}`}
              >
                {ct.ticketCode} · {ct.seatNumber}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
