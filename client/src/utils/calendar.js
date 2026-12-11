const pad2 = (n) => String(n).padStart(2, '0');

export const WEEKDAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/**
 * Convert a Date or ISO timestamp into a local YYYY-MM-DD key.
 * @param {Date|string} input
 * @returns {string}
 */
export const toDateKey = (input) => {
  if (!input) return '';
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
};

/**
 * Convert a year and 0-based month index into a YYYY-MM key.
 * @param {number} year
 * @param {number} monthIndex
 * @returns {string}
 */
export const toMonthKey = (year, monthIndex) => `${year}-${pad2(monthIndex + 1)}`;

/**
 * Format a year + 0-based month index for the calendar heading (e.g. "December 2026").
 * @param {number} year
 * @param {number} monthIndex
 * @returns {string}
 */
export const formatMonthYear = (year, monthIndex) =>
  new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(
    new Date(year, monthIndex, 1)
  );

/**
 * Format a YYYY-MM-DD key as a readable editorial day heading.
 * @param {string} dateKey
 * @returns {string}
 */
export const formatDayHeading = (dateKey) => {
  if (!dateKey) return '';
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
};

/**
 * Format short local time for calendar pills (e.g. "7:30 PM").
 * @param {string|Date} isoDate
 * @returns {string}
 */
export const formatTimeOnly = (isoDate) => {
  if (!isoDate) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(isoDate));
};

/**
 * Build the matrix cells for a Sunday-Saturday month calendar (always 35 or 42 cells).
 * @param {number} year
 * @param {number} monthIndex 0-based month index
 * @returns {{ date: Date, dateKey: string, dayOfMonth: number, inCurrentMonth: boolean }[]}
 */
export const buildMonthGrid = (year, monthIndex) => {
  const firstDayOfMonth = new Date(year, monthIndex, 1);
  const startWeekday = firstDayOfMonth.getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((startWeekday + daysInMonth) / 7) * 7;

  const cells = [];
  for (let i = 0; i < totalCells; i += 1) {
    const dayOffset = i - startWeekday;
    const cellDate = new Date(year, monthIndex, 1 + dayOffset);
    cells.push({
      date: cellDate,
      dateKey: toDateKey(cellDate),
      dayOfMonth: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === monthIndex && cellDate.getFullYear() === year,
    });
  }
  return cells;
};

/**
 * Group events by local YYYY-MM-DD key, preserving chronological time order per day.
 * @param {object[]} events
 * @returns {Map<string, object[]>}
 */
export const groupEventsByDay = (events = []) => {
  const map = new Map();
  const sorted = [...events].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

  for (const evt of sorted) {
    const key = toDateKey(evt.dateTime);
    if (!key) continue;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(evt);
  }
  return map;
};

/**
 * Summarize distinct months present in an event list for quick month jumping.
 * @param {object[]} events
 * @returns {{ key: string, year: number, monthIndex: number, label: string, count: number }[]}
 */
export const summarizeEventMonths = (events = []) => {
  const counts = new Map();
  const sorted = [...events].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));

  for (const evt of sorted) {
    const date = new Date(evt.dateTime);
    if (Number.isNaN(date.getTime())) continue;
    const year = date.getFullYear();
    const monthIndex = date.getMonth();
    const key = toMonthKey(year, monthIndex);
    if (!counts.has(key)) {
      const label = new Intl.DateTimeFormat('en-US', {
        month: 'short',
        year: 'numeric',
      }).format(new Date(year, monthIndex, 1));
      counts.set(key, { key, year, monthIndex, label, count: 0 });
    }
    counts.get(key).count += 1;
  }

  return Array.from(counts.values());
};

/**
 * Pick the initial month + day to focus on: the earliest upcoming event's date,
 * or fallbackDate if no upcoming events exist.
 * @param {object[]} events
 * @param {Date} [fallbackDate]
 * @returns {{ year: number, monthIndex: number, dateKey: string }}
 */
export const getInitialCalendarFocus = (events = [], fallbackDate = new Date()) => {
  const nowMs = fallbackDate.getTime();
  const sorted = [...events].sort((a, b) => new Date(a.dateTime) - new Date(b.dateTime));
  const nextUpcoming =
    sorted.find((evt) => new Date(evt.dateTime).getTime() >= nowMs) || sorted[0];

  if (nextUpcoming) {
    const d = new Date(nextUpcoming.dateTime);
    if (!Number.isNaN(d.getTime())) {
      return {
        year: d.getFullYear(),
        monthIndex: d.getMonth(),
        dateKey: toDateKey(d),
      };
    }
  }

  return {
    year: fallbackDate.getFullYear(),
    monthIndex: fallbackDate.getMonth(),
    dateKey: toDateKey(fallbackDate),
  };
};

const toIcsUtcTimestamp = (date) =>
  date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

const escapeIcsText = (text = '') =>
  String(text).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');

/**
 * Build a Google Calendar "Add Event" URL (assumes a 2-hour performance window).
 * @param {object} event
 * @returns {string}
 */
export const buildGoogleCalendarUrl = (event) => {
  const start = new Date(event.dateTime);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${event.name} (${event.eventCode || 'Marquee'})`,
    dates: `${toIcsUtcTimestamp(start)}/${toIcsUtcTimestamp(end)}`,
    location: event.venue || '',
    details: `Marquee Box Office pass · Code: ${event.eventCode || ''} · Category: ${event.category || ''}`,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
};

/**
 * Generate RFC 5545 .ics file contents for a single event.
 * @param {object} event
 * @returns {string}
 */
export const buildEventIcsContent = (event) => {
  const start = new Date(event.dateTime);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  const uid = `${event._id || event.eventCode || 'marquee-event'}@marquee-box-office`;

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Marquee Box Office//Event Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${toIcsUtcTimestamp(new Date())}`,
    `DTSTART:${toIcsUtcTimestamp(start)}`,
    `DTEND:${toIcsUtcTimestamp(end)}`,
    `SUMMARY:${escapeIcsText(event.name)}`,
    `LOCATION:${escapeIcsText(event.venue || '')}`,
    `DESCRIPTION:${escapeIcsText(`Event Code: ${event.eventCode || ''} | Category: ${event.category || ''}`)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
};

/**
 * Trigger a browser download of an .ics calendar file for an event.
 * @param {object} event
 */
export const downloadEventIcs = (event) => {
  const content = buildEventIcsContent(event);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(event.eventCode || 'event').toLowerCase()}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
