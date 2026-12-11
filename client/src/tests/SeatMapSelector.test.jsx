import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import SeatMapSelector from '../components/events/SeatMapSelector';

describe('SeatMapSelector', () => {
  const sampleSeats = [
    { seatNumber: 'A1', row: 'A', number: 1, status: 'available' },
    { seatNumber: 'A2', row: 'A', number: 2, status: 'booked' },
    { seatNumber: 'A3', row: 'A', number: 3, status: 'available' },
  ];

  it('renders available/booked seats, disables booked seats, and toggles available seats', () => {
    const onToggleSeat = vi.fn();

    render(
      <SeatMapSelector
        seats={sampleSeats}
        selectedSeats={['A3']}
        onToggleSeat={onToggleSeat}
      />
    );

    const bookedSeat = screen.getByRole('button', { name: /seat a2 \(booked\)/i });
    expect(bookedSeat).toBeDisabled();

    const selectedSeat = screen.getByRole('button', { name: /seat a3 \(selected\)/i });
    expect(selectedSeat).toHaveAttribute('aria-pressed', 'true');

    const availableSeat = screen.getByRole('button', { name: /seat a1 \(available\)/i });
    fireEvent.click(availableSeat);
    expect(onToggleSeat).toHaveBeenCalledWith('A1');
  });
});
