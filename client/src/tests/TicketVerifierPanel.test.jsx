import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import TicketVerifierPanel from '../components/admin/TicketVerifierPanel';
import { ticketApi } from '../api/ticketApi';

vi.mock('../api/ticketApi', () => ({
  ticketApi: {
    getBookingTickets: vi.fn(),
    verifyTicket: vi.fn(),
  },
}));

describe('TicketVerifierPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('verifies a valid ticket code and displays entry granted summary', async () => {
    ticketApi.verifyTicket.mockResolvedValue({
      _id: 't1',
      ticketCode: 'TKT-99887766',
      seatNumber: 'B4',
      checkedInAt: new Date().toISOString(),
      event: { eventCode: 'QR-01', name: 'Symphony Premiere' },
      user: { name: 'Alice Patron', email: 'alice@example.com' },
    });

    render(<TicketVerifierPanel />);

    fireEvent.change(screen.getByLabelText(/ticket code or qr token/i), {
      target: { value: 'TKT-99887766' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify & check in/i }));

    expect(await screen.findByText(/valid pass — entry granted/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Alice Patron/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('B4')).toBeInTheDocument();
  });

  it('displays ENTRY DENIED error when ticket verification fails', async () => {
    ticketApi.verifyTicket.mockRejectedValue({
      response: { data: { message: 'Ticket has already been checked in' } },
    });

    render(<TicketVerifierPanel />);

    fireEvent.change(screen.getByLabelText(/ticket code or qr token/i), {
      target: { value: 'TKT-REUSED' },
    });
    fireEvent.click(screen.getByRole('button', { name: /verify & check in/i }));

    await waitFor(() => {
      expect(screen.getByText('ENTRY DENIED')).toBeInTheDocument();
      expect(screen.getByText('Ticket has already been checked in')).toBeInTheDocument();
    });
  });
});
