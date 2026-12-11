import { describe, it, expect } from 'vitest';
import {
  buildEventIcsContent,
  buildGoogleCalendarUrl,
  buildMonthGrid,
  getInitialCalendarFocus,
  groupEventsByDay,
  summarizeEventMonths,
  toDateKey,
} from '../utils/calendar';

describe('calendar utilities', () => {
  it('builds a full Sunday-Saturday month matrix with leading/trailing cells', () => {
    const cells = buildMonthGrid(2026, 11); // December 2026 (starts Tuesday Dec 1)
    expect(cells.length).toBe(35);
    expect(cells[0].inCurrentMonth).toBe(false); // Nov 29
    expect(cells[2].dateKey).toBe('2026-12-01');
    expect(cells[2].inCurrentMonth).toBe(true);
    expect(cells[32].dateKey).toBe('2026-12-31');
    expect(cells[34].inCurrentMonth).toBe(false); // Jan 2
  });

  it('groups events by local date sorted chronologically and summarizes months', () => {
    const sample = [
      { _id: 'e2', name: 'Late Show', dateTime: new Date(2026, 11, 22, 20, 0).toISOString() },
      { _id: 'e1', name: 'Morning Keynote', dateTime: new Date(2026, 11, 22, 10, 30).toISOString() },
      { _id: 'e3', name: 'New Year Concert', dateTime: new Date(2027, 0, 5, 19, 0).toISOString() },
    ];

    const grouped = groupEventsByDay(sample);
    expect(grouped.get('2026-12-22').map((e) => e.name)).toEqual([
      'Morning Keynote',
      'Late Show',
    ]);
    expect(grouped.get('2027-01-05')).toHaveLength(1);

    const summaries = summarizeEventMonths(sample);
    expect(summaries).toHaveLength(2);
    expect(summaries[0]).toMatchObject({ key: '2026-12', count: 2 });
    expect(summaries[1]).toMatchObject({ key: '2027-01', count: 1 });
  });

  it('focuses on the earliest upcoming event and generates ICS & Google Calendar links', () => {
    const now = new Date(2026, 11, 10, 9, 0);
    const events = [
      {
        _id: 'e-past',
        eventCode: 'OLD-1',
        name: 'Past Gala',
        venue: 'Hall A',
        category: 'concert',
        dateTime: new Date(2026, 11, 1, 18, 0).toISOString(),
      },
      {
        _id: 'e-next',
        eventCode: 'CNF-2026-04',
        name: 'Craftsmanship Summit',
        venue: 'Bandra Convention Hall',
        category: 'conference',
        dateTime: new Date(2026, 11, 22, 10, 30).toISOString(),
      },
    ];

    const focus = getInitialCalendarFocus(events, now);
    expect(focus).toEqual({
      year: 2026,
      monthIndex: 11,
      dateKey: toDateKey(events[1].dateTime),
    });

    const gcalUrl = buildGoogleCalendarUrl(events[1]);
    expect(gcalUrl).toContain('calendar.google.com/calendar/render');
    expect(gcalUrl).toContain('Craftsmanship+Summit');

    const ics = buildEventIcsContent(events[1]);
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('SUMMARY:Craftsmanship Summit');
    expect(ics).toContain('LOCATION:Bandra Convention Hall');
    expect(ics).toContain('END:VCALENDAR');
  });
});
