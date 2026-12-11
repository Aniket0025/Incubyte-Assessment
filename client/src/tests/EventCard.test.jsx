import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import EventCard from '../components/events/EventCard';

describe('EventCard', () => {
  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const baseEvent = {
    _id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Midnight Brass Ensemble',
    venue: 'Royal Opera Conservatory',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 85,
    seatsAvailable: 40,
  };

  it('renders event details and enables Book button when seats are available', () => {
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} onBook={onBook} />);

    expect(screen.getByText('CON-2026-01')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Midnight Brass Ensemble' })).toBeInTheDocument();
    expect(screen.getByText('40 seats open')).toBeInTheDocument();

    const bookBtn = screen.getByRole('button', { name: /book/i });
    expect(bookBtn).toBeEnabled();
    fireEvent.click(bookBtn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seatsAvailable: 0 }} onBook={vi.fn()} />);

    const soldOutBtn = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutBtn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(<EventCard event={{ ...baseEvent, dateTime: pastDate }} onBook={vi.fn()} />);

    const closedBtn = screen.getByRole('button', { name: /closed/i });
    expect(closedBtn).toBeDisabled();
  });

  it('renders wishlist and favorite toggle buttons with accurate pressed states', () => {
    const onToggleWishlist = vi.fn();
    const onToggleFavorite = vi.fn();

    render(
      <EventCard
        event={baseEvent}
        onBook={vi.fn()}
        isWishlisted
        isFavorited={false}
        onToggleWishlist={onToggleWishlist}
        onToggleFavorite={onToggleFavorite}
      />
    );

    const wishlistBtn = screen.getByRole('button', { name: /remove from wishlist/i });
    const favoriteBtn = screen.getByRole('button', { name: /add to favorites/i });

    expect(wishlistBtn).toHaveAttribute('aria-pressed', 'true');
    expect(favoriteBtn).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(wishlistBtn);
    fireEvent.click(favoriteBtn);

    expect(onToggleWishlist).toHaveBeenCalledWith(baseEvent);
    expect(onToggleFavorite).toHaveBeenCalledWith(baseEvent);
  });

  it('displays rating summary and triggers onOpenReviews when clicked', () => {
    const onOpenReviews = vi.fn();

    render(
      <EventCard
        event={{ ...baseEvent, averageRating: 4.8, reviewCount: 14 }}
        onBook={vi.fn()}
        onOpenReviews={onOpenReviews}
      />
    );

    const reviewBtn = screen.getByRole('button', { name: /4\.8 \(14 reviews\)/i });
    fireEvent.click(reviewBtn);
    expect(onOpenReviews).toHaveBeenCalled();
  });

  it('shows Join Waitlist and Leave Waitlist actions when event is sold out and waitlist handlers are provided', () => {
    const onJoinWaitlist = vi.fn();
    const onLeaveWaitlist = vi.fn();

    const { rerender } = render(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        onBook={vi.fn()}
        onJoinWaitlist={onJoinWaitlist}
        onLeaveWaitlist={onLeaveWaitlist}
      />
    );

    const joinBtn = screen.getByRole('button', { name: /join waitlist/i });
    fireEvent.click(joinBtn);
    expect(onJoinWaitlist).toHaveBeenCalledWith({ ...baseEvent, seatsAvailable: 0 });

    rerender(
      <EventCard
        event={{ ...baseEvent, seatsAvailable: 0 }}
        onBook={vi.fn()}
        onJoinWaitlist={onJoinWaitlist}
        onLeaveWaitlist={onLeaveWaitlist}
        waitlistEntry={{ _id: 'wl-1', position: 2, status: 'waiting' }}
      />
    );

    expect(screen.getByText('Waitlist #2')).toBeInTheDocument();
    const leaveBtn = screen.getByRole('button', { name: /leave waitlist/i });
    fireEvent.click(leaveBtn);
    expect(onLeaveWaitlist).toHaveBeenCalled();
  });

  it('triggers onShare when the share button is clicked', () => {
    const onShare = vi.fn();
    render(<EventCard event={baseEvent} onBook={vi.fn()} onShare={onShare} />);

    fireEvent.click(screen.getByRole('button', { name: /share midnight brass ensemble/i }));
    expect(onShare).toHaveBeenCalledWith(baseEvent);
  });
});
