import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import EventCalendar from '../components/events/EventCalendar';

describe('EventCalendar', () => {
  const sampleEvents = [
    {
      _id: 'evt-1',
      eventCode: 'CNF-2026-04',
      name: 'Craftsmanship Summit',
      venue: 'Grand Convention Hall',
      category: 'conference',
      dateTime: new Date(2030, 11, 22, 10, 30).toISOString(),
      ticketPrice: 140,
      seatsAvailable: 42,
      averageRating: 4.8,
      reviewCount: 5,
    },
    {
      _id: 'evt-2',
      eventCode: 'CON-2030-09',
      name: 'Winter Symphony',
      venue: 'Symphony Center',
      category: 'concert',
      dateTime: new Date(2030, 11, 28, 19, 30).toISOString(),
      ticketPrice: 95,
      seatsAvailable: 0,
    },
    {
      _id: 'evt-3',
      eventCode: 'THE-2031-01',
      name: 'Hamlet Revival',
      venue: 'Royal Playhouse',
      category: 'theatre',
      dateTime: new Date(2031, 0, 10, 20, 0).toISOString(),
      ticketPrice: 75,
      seatsAvailable: 18,
    },
  ];

  it('focuses initial month playbill, switches dates, filters categories, and triggers book/waitlist actions', () => {
    const onBook = vi.fn();
    const onJoinWaitlist = vi.fn();

    render(
      <EventCalendar
        events={sampleEvents}
        onBook={onBook}
        onJoinWaitlist={onJoinWaitlist}
      />
    );

    // Lands on December 2030 (earliest event) and shows Dec 22 playbill
    expect(screen.getByRole('heading', { name: 'December 2030' })).toBeInTheDocument();
    expect(screen.getAllByText('Craftsmanship Summit').length).toBeGreaterThanOrEqual(1);

    // Book button works directly from Playbill panel
    fireEvent.click(screen.getByRole('button', { name: /book seats/i }));
    expect(onBook).toHaveBeenCalledWith(sampleEvents[0]);

    // Click Dec 28 (sold-out concert) -> shows Join Waitlist button in Playbill
    const dec28Cell = screen.getByRole('button', { name: /december 28, 2030 — 1 show/i });
    fireEvent.click(dec28Cell);
    fireEvent.click(screen.getByRole('button', { name: /join waitlist/i }));
    expect(onJoinWaitlist).toHaveBeenCalledWith(sampleEvents[1]);

    // Jump to January 2031 using quick jump pill
    fireEvent.click(screen.getByRole('button', { name: /jan 2031 \(1\)/i }));
    expect(screen.getByRole('heading', { name: 'January 2031' })).toBeInTheDocument();
    expect(screen.getAllByText('Hamlet Revival').length).toBeGreaterThanOrEqual(1);

    // Category filter hides Theatre when Concert is chosen
    fireEvent.click(screen.getByRole('button', { name: /concert \(1\)/i }));
    expect(screen.getByText(/no performances scheduled on this date/i)).toBeInTheDocument();
  });

  it('toggles between Day and full Month schedule agenda', () => {
    render(<EventCalendar events={sampleEvents} onBook={vi.fn()} />);

    fireEvent.click(screen.getByRole('button', { name: /month \(2\)/i }));
    expect(screen.getByRole('heading', { name: 'December 2030 Schedule' })).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });
});
