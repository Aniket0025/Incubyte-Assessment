import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import DigitalTicketsModal from '../components/bookings/DigitalTicketsModal';
import { ticketApi } from '../api/ticketApi';

vi.mock('../api/ticketApi', () => ({
  ticketApi: {
    getBookingTickets: vi.fn(),
    verifyTicket: vi.fn(),
  },
}));

describe('DigitalTicketsModal', () => {
  const sampleBooking = {
    _id: 'bkg-1',
    event: {
      eventCode: 'QR-2026-01',
      name: 'Symphony Premiere',
      dateTime: new Date(Date.now() + 86400000).toISOString(),
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and renders individual QR digital passes with seat numbers and ticket codes', async () => {
    ticketApi.getBookingTickets.mockResolvedValue([
      {
        _id: 't1',
        ticketCode: 'TKT-1111AAAA',
        qrToken: 'tok-1',
        qrCodeDataUrl: 'data:image/png;base64,AAAA',
        seatNumber: 'A1',
        status: 'valid',
      },
      {
        _id: 't2',
        ticketCode: 'TKT-2222BBBB',
        qrToken: 'tok-2',
        qrCodeDataUrl: 'data:image/png;base64,BBBB',
        seatNumber: 'A2',
        status: 'checked_in',
      },
    ]);

    render(<DigitalTicketsModal booking={sampleBooking} isOpen onClose={vi.fn()} />);

    expect(await screen.findByText('TKT-1111AAAA')).toBeInTheDocument();
    expect(screen.getByText('TKT-2222BBBB')).toBeInTheDocument();
    expect(screen.getByText('A1')).toBeInTheDocument();
    expect(screen.getByText('A2')).toBeInTheDocument();
    expect(screen.getByAltText('QR code for TKT-1111AAAA')).toHaveAttribute(
      'src',
      'data:image/png;base64,AAAA'
    );
    expect(screen.getByText('Valid Pass')).toBeInTheDocument();
    expect(screen.getByText('Checked In')).toBeInTheDocument();
  });

  it('opens a high-contrast full screen QR view when clicking a QR code and allows switching/closing', async () => {
    ticketApi.getBookingTickets.mockResolvedValue([
      {
        _id: 't1',
        ticketCode: 'TKT-1111AAAA',
        qrToken: 'tok-1',
        qrCodeDataUrl: 'data:image/png;base64,AAAA',
        seatNumber: 'A1',
        status: 'valid',
      },
      {
        _id: 't2',
        ticketCode: 'TKT-2222BBBB',
        qrToken: 'tok-2',
        qrCodeDataUrl: 'data:image/png;base64,BBBB',
        seatNumber: 'A2',
        status: 'valid',
      },
    ]);

    render(<DigitalTicketsModal booking={sampleBooking} isOpen onClose={vi.fn()} />);

    const expandButton = await screen.findByRole('button', {
      name: /expand qr code for tkt-1111aaaa/i,
    });
    fireEvent.click(expandButton);

    const fullScreenImg = screen.getByAltText('Full screen QR code for TKT-1111AAAA');
    expect(fullScreenImg).toHaveAttribute('src', 'data:image/png;base64,AAAA');
    expect(screen.getByText(/present at venue gate scanner/i)).toBeInTheDocument();

    // Switch to second pass in full screen
    fireEvent.click(screen.getByRole('button', { name: /next pass qr/i }));
    expect(screen.getByAltText('Full screen QR code for TKT-2222BBBB')).toHaveAttribute(
      'src',
      'data:image/png;base64,BBBB'
    );

    // Close full screen QR without unmounting main modal
    fireEvent.click(screen.getByRole('button', { name: /close full screen qr/i }));
    expect(screen.queryByAltText('Full screen QR code for TKT-2222BBBB')).not.toBeInTheDocument();
    expect(screen.getByText('Digital Box Office Passes')).toBeInTheDocument();
  });
});
