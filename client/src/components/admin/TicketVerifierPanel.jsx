import { useState } from 'react';
import { QrCode, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import { ticketApi } from '../../api/ticketApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatEventDate } from '../../utils/formatters';

export default function TicketVerifierPanel() {
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verifiedTicket, setVerifiedTicket] = useState(null);
  const [error, setError] = useState('');
  const [recentCheckIns, setRecentCheckIns] = useState([]);

  const handleVerify = async (e) => {
    e.preventDefault();
    const trimmed = code.trim();
    if (!trimmed) return;

    setSubmitting(true);
    setError('');
    setVerifiedTicket(null);

    try {
      const ticket = await ticketApi.verifyTicket(trimmed);
      setVerifiedTicket(ticket);
      setRecentCheckIns((prev) => [ticket, ...prev].slice(0, 5));
      setCode('');
    } catch (err) {
      setError(extractErrorMessage(err, 'Ticket verification failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="rounded-xl border border-[#E5DDD0] bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-2 border-b border-[#E5DDD0] pb-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#C84B31]" />
            <h2 className="font-display text-xl font-semibold text-[#181615]">
              Gate QR Ticket Verifier
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#5C554E]">
            Scan a patron QR payload or enter their pass code (e.g. TKT-A1B2C3D4) to validate and check in entry.
          </p>
        </div>
      </div>

      <form onSubmit={handleVerify} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <QrCode className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C837A]" />
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="Paste scanned QR token or enter TKT-XXXXXXXX"
            aria-label="Ticket code or QR token"
            className="font-mono w-full rounded-lg border border-[#D8CEBE] bg-[#FAF7F2]/60 py-2.5 pr-3.5 pl-10 text-sm text-[#181615] placeholder-[#9B9186] focus:border-[#C84B31] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={submitting || !code.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#181615] px-5 py-2.5 text-sm font-semibold text-[#FAF7F2] transition-colors hover:bg-[#1E4D3B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {submitting ? 'Verifying...' : 'Verify & Check In'}
        </button>
      </form>

      {verifiedTicket && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-[#1E4D3B]/30 bg-[#F4FAF7] p-4"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1E4D3B]" />
            <div className="space-y-1 text-sm">
              <p className="font-semibold text-[#1E4D3B]">
                VALID PASS &mdash; ENTRY GRANTED
              </p>
              <p className="font-display text-base font-semibold text-[#181615]">
                {verifiedTicket.event?.name} ({verifiedTicket.event?.eventCode})
              </p>
              <p className="text-xs text-[#5C554E]">
                Holder: <strong className="text-[#181615]">{verifiedTicket.user?.name}</strong> (
                {verifiedTicket.user?.email}) &middot; Seat:{' '}
                <span className="font-mono font-semibold text-[#181615]">
                  {verifiedTicket.seatNumber}
                </span>{' '}
                &middot; Code:{' '}
                <span className="font-mono font-semibold text-[#181615]">
                  {verifiedTicket.ticketCode}
                </span>
              </p>
              <p className="font-mono text-[11px] text-[#5C554E]">
                Checked in at {formatEventDate(verifiedTicket.checkedInAt)}
              </p>
            </div>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#9E2A2B]/30 bg-[#FFF8F8] p-4 text-sm text-[#9E2A2B]"
        >
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">ENTRY DENIED</p>
            <p className="mt-0.5 text-xs">{error}</p>
          </div>
        </div>
      )}

      {recentCheckIns.length > 0 && (
        <div className="mt-5 border-t border-dashed border-[#D8CEBE] pt-4">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Recent Gate Check-ins
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {recentCheckIns.map((item) => (
              <span
                key={item._id || item.ticketCode}
                className="font-mono inline-flex items-center gap-1.5 rounded-full border border-[#E5DDD0] bg-[#FAF7F2] px-3 py-1 text-xs text-[#181615]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#1E4D3B]" />
                {item.ticketCode} &middot; {item.seatNumber} ({item.user?.name})
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
