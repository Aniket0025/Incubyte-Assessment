import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import PaymentCheckoutStep from '../components/events/PaymentCheckoutStep';

describe('PaymentCheckoutStep', () => {
  const sampleEvent = {
    _id: 'evt-1',
    name: 'Orchestra Gala',
    ticketPrice: 75,
  };

  it('switches payment methods, supports decline simulation, and submits payment payload', () => {
    const onPay = vi.fn();
    render(
      <PaymentCheckoutStep
        event={sampleEvent}
        ticketCount={2}
        selectedSeats={['A1', 'A2']}
        onBack={vi.fn()}
        onPay={onPay}
        isProcessing={false}
        error=""
      />
    );

    expect(screen.getByText('$150')).toBeInTheDocument();
    expect(screen.getByText(/2 seats \(A1, A2\)/i)).toBeInTheDocument();

    // Switch to UPI and trigger Decline simulation
    fireEvent.click(screen.getByRole('button', { name: /upi/i }));
    fireEvent.change(screen.getByLabelText(/upi id/i), {
      target: { value: 'aniket@okicici' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^decline$/i }));
    fireEvent.click(screen.getByRole('button', { name: /pay \$150 & confirm/i }));

    expect(onPay).toHaveBeenCalledWith(
      expect.objectContaining({
        eventId: 'evt-1',
        seatNumbers: ['A1', 'A2'],
        method: 'upi',
        upiId: 'aniket@okicici',
        simulateOutcome: 'decline',
      })
    );
  });
});
