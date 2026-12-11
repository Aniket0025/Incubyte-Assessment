export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'];

export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));
};

export const formatEventDate = (isoDate) => {
  if (!isoDate) return 'TBA';
  const date = new Date(isoDate);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
};

export const formatShortDate = (isoDate) => {
  if (!isoDate) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(isoDate));
};

export const isEventStarted = (dateTime) => {
  return new Date(dateTime) <= new Date();
};

export const isSoldOut = (seatsAvailable) => {
  return Number(seatsAvailable) <= 0;
};

export const canCancelBooking = (booking) => {
  if (!booking || booking.status !== 'confirmed') return false;
  if (!booking.event?.dateTime) return false;
  return !isEventStarted(booking.event.dateTime);
};

export const toDateTimeLocalInput = (isoDate) => {
  if (!isoDate) return '';
  const date = new Date(isoDate);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const getCapacityMetrics = (event) => {
  const booked = Array.isArray(event?.bookedSeats) ? event.bookedSeats.length : 0;
  const open = Number(event?.seatsAvailable || 0);
  const total = booked + open;
  const fillPct = total > 0 ? Math.round((booked / total) * 100) : 0;
  const unsoldValue = Number((open * Number(event?.ticketPrice || 0)).toFixed(2));
  return { booked, open, total, fillPct, unsoldValue };
};
