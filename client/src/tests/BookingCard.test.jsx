import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import BookingCard from '../components/bookings/BookingCard';

describe('BookingCard', () => {
  const futureDate = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
  const pastDate = new Date(Date.now() - 48 * 3600 * 1000).toISOString();

  const baseBooking = {
    _id: 'bkg-1',
    tickets: 2,
    totalPrice: 170,
    bookedAt: new Date().toISOString(),
    status: 'confirmed',
    event: {
      _id: 'evt-1',
      eventCode: 'CON-2026-01',
      name: 'Midnight Brass Ensemble',
      venue: 'Royal Opera Conservatory',
      dateTime: futureDate,
    },
  };

  it('shows Cancel Booking button for confirmed upcoming event booking', () => {
    render(<BookingCard booking={baseBooking} onRequestCancel={vi.fn()} isCancelling={false} />);
    expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument();
  });

  it('hides Cancel Booking button when booking is already cancelled', () => {
    render(
      <BookingCard
        booking={{ ...baseBooking, status: 'cancelled' }}
        onRequestCancel={vi.fn()}
        isCancelling={false}
      />
    );
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('hides Cancel Booking button once event has already started', () => {
    render(
      <BookingCard
        booking={{ ...baseBooking, event: { ...baseBooking.event, dateTime: pastDate } }}
        onRequestCancel={vi.fn()}
        isCancelling={false}
      />
    );
    expect(screen.queryByRole('button', { name: /cancel booking/i })).not.toBeInTheDocument();
  });

  it('renders assigned seatNumbers badges and triggers Digital Tickets modal when button is clicked', () => {
    const onOpenTickets = vi.fn();
    const bookingWithSeats = {
      ...baseBooking,
      seatNumbers: ['A3', 'B1'],
      payment: { transactionId: 'PAY-12345678', paymentStatus: 'paid' },
    };
    render(
      <BookingCard
        booking={bookingWithSeats}
        onRequestCancel={vi.fn()}
        onOpenTickets={onOpenTickets}
        isCancelling={false}
      />
    );
    expect(screen.getByText('A3')).toBeInTheDocument();
    expect(screen.getByText('B1')).toBeInTheDocument();
    expect(screen.getByText(/paid · PAY-12345678/i)).toBeInTheDocument();

    screen.getByRole('button', { name: /digital tickets/i }).click();
    expect(onOpenTickets).toHaveBeenCalledWith(bookingWithSeats);
  });

  it('triggers onShare when the Share button is clicked on a booking card', () => {
    const onShare = vi.fn();
    render(
      <BookingCard
        booking={baseBooking}
        onRequestCancel={vi.fn()}
        onShare={onShare}
        isCancelling={false}
      />
    );

    screen.getByRole('button', { name: /share midnight brass ensemble/i }).click();
    expect(onShare).toHaveBeenCalledWith(baseBooking.event);
  });
});
