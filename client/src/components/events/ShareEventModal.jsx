import { useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Send,
  Share2,
  Globe,
  ExternalLink,
} from 'lucide-react';
import Modal from '../common/Modal';
import StatusBadge from '../common/StatusBadge';
import EventBanner from './EventBanner';
import { formatCurrency, formatEventDate, isSoldOut } from '../../utils/formatters';
import { buildSocialShareLinks } from '../../utils/share';

export default function ShareEventModal({ event, isOpen, onClose }) {
  const [copiedMode, setCopiedMode] = useState(null); // 'link' | 'invite' | null

  if (!event) return null;

  const links = buildSocialShareLinks(event);
  const soldOut = isSoldOut(event.seatsAvailable);
  const supportsNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async (value, mode) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedMode(mode);
      setTimeout(() => setCopiedMode(null), 2000);
    } catch {
      // Clipboard API may be restricted in non-HTTPS contexts
    }
  };

  const handleNativeShare = async () => {
    if (!supportsNativeShare) return;
    try {
      await navigator.share({
        title: event.name,
        text: links.text,
        url: links.url,
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  const socialChannels = [
    {
      name: 'WhatsApp',
      href: links.whatsapp,
      icon: MessageCircle,
      accent: 'border-[#1E4D3B]/30 bg-[#EFF7F3] text-[#1E4D3B] hover:bg-[#1E4D3B] hover:text-white',
      external: true,
    },
    {
      name: 'X / Twitter',
      href: links.x,
      icon: ExternalLink,
      accent: 'border-[#181615]/25 bg-[#F2EDE4] text-[#181615] hover:bg-[#181615] hover:text-white',
      external: true,
    },
    {
      name: 'LinkedIn',
      href: links.linkedin,
      icon: Globe,
      accent: 'border-[#181615]/25 bg-[#FAF7F2] text-[#181615] hover:bg-[#181615] hover:text-white',
      external: true,
    },
    {
      name: 'Telegram',
      href: links.telegram,
      icon: Send,
      accent: 'border-[#C84B31]/30 bg-[#FFF4F1] text-[#C84B31] hover:bg-[#C84B31] hover:text-white',
      external: true,
    },
    {
      name: 'Email',
      href: links.email,
      icon: Mail,
      accent: 'border-[#B87314]/35 bg-[#FFF8EB] text-[#965B0A] hover:bg-[#B87314] hover:text-white',
      external: false,
    },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Share Event"
      subtitle={`${event.eventCode || ''} · Invite friends to the Box Office`}
    >
      <div className="space-y-4">
        {/* Event Preview Card */}
        <div className="overflow-hidden rounded-xl border border-[#E5DDD0] bg-[#FAF7F2]">
          <EventBanner
            event={event}
            heightClass="h-28"
            roundedClass="rounded-none"
            showCategoryOverlay={false}
          />
          <div className="p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#C84B31]">
              {event.category} · {event.eventCode}
            </span>
            <StatusBadge tone={soldOut ? 'crimson' : 'pine'} mono>
              {soldOut ? 'Sold Out' : `${event.seatsAvailable} seats left`}
            </StatusBadge>
          </div>
          <h3 className="font-display mt-1.5 text-lg font-semibold text-[#181615]">{event.name}</h3>
          <p className="mt-1 text-xs text-[#5C554E]">{event.venue}</p>
          <div className="mt-2.5 flex items-center justify-between border-t border-dashed border-[#D8CEBE] pt-2.5 text-xs">
            <span className="font-mono text-[#5C554E] tabular-nums">
              {formatEventDate(event.dateTime)}
            </span>
            <span className="font-mono font-semibold text-[#181615] tabular-nums">
              {formatCurrency(event.ticketPrice)} / seat
            </span>
          </div>
          </div>
        </div>

        {/* Copy Direct Link */}
        <div>
          <label
            htmlFor="share-event-url"
            className="block text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]"
          >
            Direct Event Link
          </label>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="share-event-url"
              type="text"
              readOnly
              value={links.url}
              onFocus={(e) => e.target.select()}
              className="font-mono min-w-0 flex-1 rounded-lg border border-[#D8CEBE] bg-[#FAF7F2] px-3 py-2 text-xs text-[#181615] focus:border-[#C84B31] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleCopy(links.url, 'link')}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#181615] px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] transition-colors hover:bg-[#C84B31]"
            >
              {copiedMode === 'link' ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </button>
          </div>
        </div>

        {/* Social Platform Buttons */}
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C554E]">
            Share on Social &amp; Messaging
          </p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {socialChannels.map((channel) => {
              const Icon = channel.icon;
              return (
                <a
                  key={channel.name}
                  href={channel.href}
                  target={channel.external ? '_blank' : undefined}
                  rel={channel.external ? 'noopener noreferrer' : undefined}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${channel.accent}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {channel.name}
                </a>
              );
            })}
          </div>
        </div>

        {/* Copy Invite Blurb / Native OS Share */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5DDD0] pt-3">
          <button
            type="button"
            onClick={() => handleCopy(links.fullInvite, 'invite')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-white px-3 py-2 text-xs font-semibold text-[#181615] transition-colors hover:bg-[#F2EDE4]"
          >
            {copiedMode === 'invite' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#1E4D3B]" />
                Invite Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Full Invite Text
              </>
            )}
          </button>

          {supportsNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B31] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A83B24]"
            >
              <Share2 className="h-3.5 w-3.5" />
              System Share
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}
