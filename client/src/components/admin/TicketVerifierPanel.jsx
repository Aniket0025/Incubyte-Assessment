import { useCallback, useEffect, useRef, useState } from 'react';
import {
  QrCode,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Camera,
  CameraOff,
  Upload,
  ShieldAlert,
  Ban,
  CopyX,
  History,
  MapPin,
} from 'lucide-react';
import { ticketApi } from '../../api/ticketApi';
import { extractErrorMessage } from '../../api/axiosClient';
import { formatEventDate } from '../../utils/formatters';
import QrCameraScanner from './QrCameraScanner';
import GateSeatMap from './GateSeatMap';
import { decodeQrFromImageFile } from '../../utils/qrDecode';

const VERDICT_META = {
  GENUINE: {
    label: 'GENUINE · GRANTED',
    badgeClass: 'border-[#1E4D3B]/35 bg-[#EFF7F3] text-[#1E4D3B]',
    dotClass: 'bg-[#1E4D3B]',
  },
  DUPLICATE: {
    label: 'DUPLICATE SCAN',
    badgeClass: 'border-[#B87314]/35 bg-[#FFF8EB] text-[#965B0A]',
    dotClass: 'bg-[#B87314]',
  },
  CANCELLED: {
    label: 'VOID / CANCELLED',
    badgeClass: 'border-[#9E2A2B]/35 bg-[#FFF8F8] text-[#9E2A2B]',
    dotClass: 'bg-[#9E2A2B]',
  },
  FAKE: {
    label: 'FAKE / TAMPERED',
    badgeClass: 'border-[#9E2A2B]/50 bg-[#9E2A2B] text-white',
    dotClass: 'bg-[#9E2A2B]',
  },
};

const getDenialHeader = (details) => {
  switch (details?.verdict) {
    case 'FAKE':
      return {
        icon: ShieldAlert,
        title:
          details.reason === 'tampered_signature'
            ? 'FAKE / TAMPERED QR SIGNATURE'
            : 'FAKE / UNRECOGNIZED PASS CODE',
        subtitle:
          'Cryptographic signature or ticket code is not valid in Box Office records. Do not admit.',
      };
    case 'DUPLICATE':
      return {
        icon: CopyX,
        title: 'DUPLICATE ENTRY — ALREADY SCANNED',
        subtitle:
          'This pass has already been checked in at the gate. Possible cloned screenshot or pass-back.',
      };
    case 'CANCELLED':
      return {
        icon: Ban,
        title: 'CANCELLED / VOIDED PASS',
        subtitle:
          'Booking was cancelled and its seat was released back to inventory.',
      };
    default:
      return null;
  }
};

export default function TicketVerifierPanel({ events = [], onTicketVerified = null }) {
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verifiedTicket, setVerifiedTicket] = useState(null);
  const [error, setError] = useState('');
  const [denialDetails, setDenialDetails] = useState(null);
  const [auditLog, setAuditLog] = useState([]);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [decodingPhoto, setDecodingPhoto] = useState(false);
  const fileInputRef = useRef(null);

  const [userSelectedEventId, setUserSelectedEventId] = useState('');
  const selectedEventId = userSelectedEventId || events[0]?._id || '';

  const [gateMapState, setGateMapState] = useState({ eventId: '', data: null, error: '' });
  const [refreshingMap, setRefreshingMap] = useState(false);
  const [highlightedSeat, setHighlightedSeat] = useState(null);

  const loadGateMap = useCallback(async (eventId) => {
    if (!eventId || typeof ticketApi.getGateSeatMap !== 'function') return;
    try {
      const data = await ticketApi.getGateSeatMap(eventId);
      setGateMapState({ eventId, data, error: '' });
    } catch (err) {
      setGateMapState({ eventId, data: null, error: extractErrorMessage(err) });
    } finally {
      setRefreshingMap(false);
    }
  }, []);

  useEffect(() => {
    if (!selectedEventId || typeof ticketApi.getGateSeatMap !== 'function') {
      return undefined;
    }
    let cancelled = false;
    ticketApi
      .getGateSeatMap(selectedEventId)
      .then((data) => {
        if (!cancelled) {
          setGateMapState({ eventId: selectedEventId, data, error: '' });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setGateMapState({ eventId: selectedEventId, data: null, error: extractErrorMessage(err) });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [selectedEventId]);

  const verifyCode = useCallback(
    async (rawInput) => {
      const trimmed = String(rawInput || '').trim();
      if (!trimmed || submitting) return;

      setSubmitting(true);
      setError('');
      setDenialDetails(null);
      setVerifiedTicket(null);
      setPhotoError('');

      try {
        const result = await ticketApi.verifyTicket(trimmed);
        setVerifiedTicket(result);
        setCode('');
        setHighlightedSeat(result.seatNumber || null);

        const targetEventId = result.event?._id || selectedEventId;
        if (result.event?._id) {
          setUserSelectedEventId(result.event._id);
        }
        if (targetEventId) {
          loadGateMap(targetEventId);
        }
        if (typeof onTicketVerified === 'function') {
          onTicketVerified(result);
        }

        setAuditLog((prev) =>
          [
            {
              id: `${result._id || result.ticketCode}-${Date.now()}`,
              verdict: 'GENUINE',
              code: result.ticketCode,
              seatNumber: result.seatNumber,
              holderName: result.user?.name || 'Patron',
              eventCode: result.event?.eventCode || '',
              message: 'Entry granted',
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            },
            ...prev,
          ].slice(0, 10)
        );
      } catch (err) {
        const msg = extractErrorMessage(err);
        const details = err?.response?.data?.details || null;
        const verdict = details?.verdict || 'FAKE';

        setError(msg);
        setDenialDetails(details);

        if (details?.ticket?.eventId) {
          setUserSelectedEventId(details.ticket.eventId);
          loadGateMap(details.ticket.eventId);
        }
        setHighlightedSeat(details?.ticket?.seatNumber || null);

        setAuditLog((prev) =>
          [
            {
              id: `deny-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              verdict,
              code:
                details?.ticket?.ticketCode ||
                (trimmed.length > 18 ? `${trimmed.slice(0, 14)}…` : trimmed),
              seatNumber: details?.ticket?.seatNumber || null,
              holderName: details?.ticket?.holderName || null,
              eventCode: details?.ticket?.eventCode || '',
              message: msg,
              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
            },
            ...prev,
          ].slice(0, 10)
        );
      } finally {
        setSubmitting(false);
      }
    },
    [submitting, selectedEventId, loadGateMap, onTicketVerified]
  );

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    await verifyCode(code);
  };

  const handlePhotoSelect = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodingPhoto(true);
    setPhotoError('');
    try {
      const decoded = await decodeQrFromImageFile(file);
      if (!decoded) {
        setPhotoError(
          'No valid QR code detected in the uploaded image. Try a sharper screenshot or use Camera / Manual entry.'
        );
        return;
      }
      setCode(decoded);
      await verifyCode(decoded);
    } catch (err) {
      setPhotoError(err?.message || 'Could not decode QR image file.');
    } finally {
      setDecodingPhoto(false);
    }
  };

  const gateMap =
    gateMapState.eventId === selectedEventId ? gateMapState.data : null;
  const mapLoading =
    Boolean(selectedEventId) &&
    typeof ticketApi.getGateSeatMap === 'function' &&
    gateMapState.eventId !== selectedEventId &&
    !gateMapState.error;

  const denialHeader = getDenialHeader(denialDetails);
  const DenialIcon = denialHeader?.icon || XCircle;

  return (
    <section className="rounded-2xl border border-[#E5DDD0] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#C84B31]" />
            <h2 className="font-display text-xl font-semibold text-[#181615]">
              Gate QR Ticket Verifier &amp; Seat Map
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-[#5C554E]">
            Scan via live camera, upload a QR pass image, or enter a pass code (`TKT-XXXXXXXX`). Counterfeit, tampered, cancelled, and duplicate passes are flagged automatically.
          </p>
        </div>

        {/* Scanner Input Mode Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPhotoError('');
              setCameraOpen((prev) => !prev);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              cameraOpen
                ? 'border-[#C84B31] bg-[#C84B31] text-white'
                : 'border-[#D8CEBE] bg-[#FAF7F2] text-[#181615] hover:border-[#181615]'
            }`}
          >
            {cameraOpen ? <CameraOff className="h-3.5 w-3.5" /> : <Camera className="h-3.5 w-3.5" />}
            {cameraOpen ? 'Stop Camera' : 'Live Camera Scan'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoSelect}
            className="hidden"
            aria-label="Upload QR code photo"
          />
          <button
            type="button"
            disabled={decodingPhoto || submitting}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-[#FAF7F2] px-3 py-1.5 text-xs font-semibold text-[#181615] transition-colors hover:border-[#181615] disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {decodingPhoto ? 'Decoding...' : 'Upload QR Photo'}
          </button>
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        {/* Left Column: Scanner Console + Verdict + Audit Log */}
        <div className="space-y-4 lg:col-span-5">
          {cameraOpen && (
            <QrCameraScanner
              isActive={cameraOpen}
              onDetected={(decoded) => {
                setCode(decoded);
                verifyCode(decoded);
              }}
              onClose={() => setCameraOpen(false)}
            />
          )}

          <form onSubmit={handleFormSubmit} className="space-y-2.5">
            <label
              htmlFor="gate-qr-input"
              className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
            >
              Manual Code / Signed QR Payload
            </label>
            <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row">
              <div className="relative flex-1">
                <QrCode className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8C837A]" />
                <input
                  id="gate-qr-input"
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
            </div>
          </form>

          {photoError && (
            <div
              role="alert"
              className="rounded-xl border border-[#B87314]/35 bg-[#FFF8EB] px-3.5 py-2.5 text-xs text-[#965B0A]"
            >
              {photoError}
            </div>
          )}

          {verifiedTicket && (
            <div
              role="status"
              className="rounded-xl border border-[#1E4D3B]/35 bg-[#F4FAF7] p-4"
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
                    Holder:{' '}
                    <strong className="text-[#181615]">{verifiedTicket.user?.name}</strong> (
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
              className={`rounded-xl border p-4 text-sm ${
                denialDetails?.verdict === 'FAKE'
                  ? 'border-[#9E2A2B] bg-[#FFF2F2] text-[#9E2A2B]'
                  : denialDetails?.verdict === 'DUPLICATE'
                    ? 'border-[#B87314]/50 bg-[#FFF8EB] text-[#965B0A]'
                    : 'border-[#9E2A2B]/30 bg-[#FFF8F8] text-[#9E2A2B]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <DenialIcon className="mt-0.5 h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">ENTRY DENIED</p>
                    {denialDetails?.verdict && (
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          VERDICT_META[denialDetails.verdict]?.badgeClass || ''
                        }`}
                      >
                        {VERDICT_META[denialDetails.verdict]?.label || denialDetails.verdict}
                      </span>
                    )}
                  </div>

                  {denialHeader && (
                    <p className="text-xs font-semibold">{denialHeader.title}</p>
                  )}
                  <p className="text-xs">{error}</p>
                  {denialHeader?.subtitle && (
                    <p className="text-[11px] opacity-85">{denialHeader.subtitle}</p>
                  )}

                  {denialDetails?.ticket && (
                    <div className="mt-2 rounded-lg border border-current/20 bg-white/75 px-3 py-2 font-mono text-[11px] text-[#181615]">
                      <p>
                        Pass: <strong>{denialDetails.ticket.ticketCode}</strong> &middot; Seat:{' '}
                        <strong>{denialDetails.ticket.seatNumber}</strong>
                      </p>
                      <p className="text-[#5C554E]">
                        Holder: {denialDetails.ticket.holderName} ({denialDetails.ticket.holderEmail})
                      </p>
                      {denialDetails.ticket.checkedInAt && (
                        <p className="text-[#965B0A]">
                          First scanned: {formatEventDate(denialDetails.ticket.checkedInAt)}
                          {denialDetails.ticket.checkedInByName
                            ? ` by ${denialDetails.ticket.checkedInByName}`
                            : ''}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Gate Audit Log (Genuine vs Duplicate vs Cancelled vs Fake) */}
          {auditLog.length > 0 && (
            <div className="border-t border-dashed border-[#D8CEBE] pt-4">
              <div className="flex items-center justify-between">
                <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
                  <History className="h-3.5 w-3.5" />
                  Gate Audit Log ({auditLog.length})
                </p>
                <button
                  type="button"
                  onClick={() => setAuditLog([])}
                  className="text-[11px] font-medium text-[#8C837A] hover:text-[#181615]"
                >
                  Clear
                </button>
              </div>
              <div className="mt-2.5 max-h-60 space-y-1.5 overflow-y-auto pr-1">
                {auditLog.map((entry) => {
                  const meta = VERDICT_META[entry.verdict] || VERDICT_META.FAKE;
                  return (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#E5DDD0] bg-[#FAF7F2] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} />
                          <span className="truncate font-mono font-semibold text-[#181615]">
                            {entry.code}
                          </span>
                          {entry.seatNumber && (
                            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#181615]">
                              Seat {entry.seatNumber}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[11px] text-[#5C554E]">
                          {entry.holderName
                            ? `${entry.holderName} · ${entry.message}`
                            : `${entry.verdict}: ${entry.message}`}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <span
                          className={`inline-block rounded border px-1.5 py-0.5 font-mono text-[9px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.label}
                        </span>
                        <span className="mt-0.5 block font-mono text-[10px] text-[#8C837A]">
                          {entry.time}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Live Event Seat Verification Map */}
        <div className="space-y-3 rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]/60 p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-dashed border-[#D8CEBE] pb-3">
            <div>
              <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
                <MapPin className="h-3.5 w-3.5 text-[#C84B31]" />
                Live Event Seat Verification Map
              </p>
              <p className="text-[11px] text-[#5C554E]">
                Spot verified patrons, pending arrivals, voided passes, and empty seats (fake if claimed).
              </p>
            </div>

            {events.length > 0 && (
              <select
                value={selectedEventId}
                onChange={(e) => {
                  setHighlightedSeat(null);
                  setUserSelectedEventId(e.target.value);
                }}
                aria-label="Select event for gate verification map"
                className="max-w-xs rounded-lg border border-[#D8CEBE] bg-white px-3 py-1.5 text-xs font-semibold text-[#181615] focus:border-[#C84B31] focus:outline-none"
              >
                {events.map((ev) => (
                  <option key={ev._id} value={ev._id}>
                    {ev.eventCode} · {ev.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {gateMapState.error && gateMapState.eventId === selectedEventId && (
            <div className="rounded-lg border border-[#9E2A2B]/30 bg-[#FFF8F8] px-3 py-2 text-xs text-[#9E2A2B]">
              {gateMapState.error}
            </div>
          )}

          <GateSeatMap
            gateMap={gateMap}
            loading={mapLoading || refreshingMap}
            highlightedSeat={highlightedSeat}
            onRefresh={() => {
              if (!selectedEventId) return;
              setRefreshingMap(true);
              loadGateMap(selectedEventId);
            }}
            onQuickVerifyCode={(ticketCode) => {
              setCode(ticketCode);
              verifyCode(ticketCode);
            }}
            verifying={submitting}
          />
        </div>
      </div>
    </section>
  );
}
