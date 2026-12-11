import { formatCurrency, formatEventDate } from './formatters';

/**
 * Build a direct shareable URL pointing to a specific event in the box office.
 * @param {object} event
 * @param {string} [origin]
 * @returns {string}
 */
export const buildEventShareUrl = (event, origin) => {
  const baseOrigin =
    origin || (typeof window !== 'undefined' && window.location?.origin) || 'http://localhost:5173';
  const identifier = event?._id || event?.eventCode || '';
  if (!identifier) return baseOrigin;
  return `${baseOrigin}/?event=${encodeURIComponent(identifier)}`;
};

/**
 * Build human-readable social sharing text for an event.
 * @param {object} event
 * @returns {string}
 */
export const buildEventShareText = (event) => {
  if (!event) return '';
  const when = formatEventDate(event.dateTime);
  const price = formatCurrency(event.ticketPrice);
  const venue = event.venue ? ` at ${event.venue}` : '';
  return `${event.name} — ${when}${venue} (${price} / seat) via Marquee Box Office`;
};

/**
 * Generate platform-specific share URLs for WhatsApp, X, LinkedIn, Telegram, and Email.
 * @param {object} event
 * @param {string} [origin]
 */
export const buildSocialShareLinks = (event, origin) => {
  const url = buildEventShareUrl(event, origin);
  const text = buildEventShareText(event);
  const fullInvite = `${text}\n${url}`;

  return {
    url,
    text,
    fullInvite,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(fullInvite)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`,
    email: `mailto:?subject=${encodeURIComponent(`Join me at ${event?.name || 'this event'}`)}&body=${encodeURIComponent(
      `${text}\n\nReserve your seats here: ${url}`
    )}`,
  };
};
