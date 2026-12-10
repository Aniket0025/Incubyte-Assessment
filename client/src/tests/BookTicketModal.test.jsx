import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import BookTicketModal from '../components/events/BookTicketModal';

describe('BookTicketModal', () => {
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
});
