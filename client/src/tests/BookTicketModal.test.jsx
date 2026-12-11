import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import BookTicketModal from '../components/events/BookTicketModal';
import { eventApi } from '../api/eventApi';

describe('BookTicketModal', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const sampleEvent = {
    _id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Jazz Night',
    venue: 'Blue Note',
    dateTime: new Date(Date.now() + 86400000).toISOString(),
    ticketPrice: 50,
    seatsAvailable: 5,
  };

  it('updates total price when ticket count increases and submits selected count', () => {
    const onConfirm = vi.fn();
    render(
      <BookTicketModal
        event={sampleEvent}
        isOpen
        onClose={vi.fn()}
        onConfirm={onConfirm}
        isSubmitting={false}
        error=""
      />
    );

    expect(screen.getByText('$50')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /increase ticket count/i }));
    fireEvent.click(screen.getByRole('button', { name: /increase ticket count/i }));

    expect(screen.getByText('$150')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith('evt-1', 3);
  });

  it('prevents selecting already-booked seats and deselects seats taken during refresh', async () => {
    const getSeatMapSpy = vi
      .spyOn(eventApi, 'getSeatMap')
      .mockResolvedValueOnce({
        eventId: 'evt-1',
        seatsAvailable: 2,
        seats: [
          { seatNumber: 'A1', row: 'A', number: 1, status: 'booked' },
          { seatNumber: 'A2', row: 'A', number: 2, status: 'available' },
          { seatNumber: 'A3', row: 'A', number: 3, status: 'available' },
        ],
      })
      .mockResolvedValueOnce({
        eventId: 'evt-1',
        seatsAvailable: 1,
        seats: [
          { seatNumber: 'A1', row: 'A', number: 1, status: 'booked' },
          { seatNumber: 'A2', row: 'A', number: 2, status: 'booked' },
          { seatNumber: 'A3', row: 'A', number: 3, status: 'available' },
        ],
      });

    render(
      <BookTicketModal
        event={sampleEvent}
        isOpen
        onClose={vi.fn()}
        onConfirm={vi.fn()}
        isSubmitting={false}
        error=""
      />
    );

    const a1Booked = await screen.findByRole('button', { name: /seat a1 \(booked\)/i });
    expect(a1Booked).toBeDisabled();
    fireEvent.click(a1Booked);

    const a2Available = screen.getByRole('button', { name: /seat a2 \(available\)/i });
    fireEvent.click(a2Available);
    expect(screen.getByRole('button', { name: /seat a2 \(selected\)/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // Refresh seat map -> A2 was booked by someone else in the meantime
    fireEvent.click(screen.getByRole('button', { name: /refresh seat map/i }));

    await waitFor(() => {
      expect(getSeatMapSpy).toHaveBeenCalledTimes(2);
      expect(screen.getByRole('button', { name: /seat a2 \(booked\)/i })).toBeDisabled();
    });

    expect(
      screen.getByText(/seat\(s\) a2 were already booked and deselected\./i)
    ).toBeInTheDocument();
  });
});
