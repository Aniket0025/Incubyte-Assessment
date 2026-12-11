const TicketService = require('../../src/services/ticket.service');

describe('TicketService (Unit)', () => {
  let mockTicketRepo;
  let mockBookingRepo;
  let ticketService;

  beforeEach(() => {
    mockTicketRepo = {
      createMany: jest.fn(),
      findByBooking: jest.fn(),
      findByCodeOrToken: jest.fn(),
      markCheckedInIfValid: jest.fn(),
      cancelByBooking: jest.fn(),
      hasCheckedInTickets: jest.fn(),
    };
    mockBookingRepo = {
      findById: jest.fn(),
    };
    ticketService = new TicketService(mockTicketRepo, mockBookingRepo);
  });

  describe('issueTicketsForBooking', () => {
    it('generates unique ticketCode, qrToken, and QR data URL for each ticket in a booking', async () => {
      mockTicketRepo.createMany.mockImplementation(async (docs) => docs);

      const booking = {
        _id: 'bkg-1',
        tickets: 3,
        seatNumbers: ['A1', 'A2', 'A3'],
      };
      const event = {
        _id: 'evt-1',
        eventCode: 'CON-2026-01',
      };

      const issued = await ticketService.issueTicketsForBooking(booking, event, 'user-1');

      expect(issued).toHaveLength(3);
      const codes = new Set(issued.map((t) => t.ticketCode));
      const tokens = new Set(issued.map((t) => t.qrToken));
      expect(codes.size).toBe(3);
      expect(tokens.size).toBe(3);

      expect(issued[0]).toMatchObject({
        booking: 'bkg-1',
        event: 'evt-1',
        user: 'user-1',
        seatNumber: 'A1',
        status: 'valid',
      });
      expect(issued[0].qrCodeDataUrl).toMatch(/^data:image\/png;base64,/);
    });
  });

  describe('getBookingTickets', () => {
    it('returns tickets for the booking owner or admin and forbids other users', async () => {
      mockBookingRepo.findById.mockResolvedValue({
        _id: 'bkg-1',
        user: 'user-1',
      });
      mockTicketRepo.findByBooking.mockResolvedValue([{ _id: 't1', ticketCode: 'TKT-111' }]);

      const ownerResult = await ticketService.getBookingTickets('bkg-1', {
        userId: 'user-1',
        role: 'user',
      });
      expect(ownerResult).toHaveLength(1);

      await expect(
        ticketService.getBookingTickets('bkg-1', { userId: 'other-user', role: 'user' })
      ).rejects.toMatchObject({ statusCode: 403 });
    });
  });

  describe('verifyTicket', () => {
    it('verifies a valid ticket and marks it checked_in', async () => {
      mockTicketRepo.findByCodeOrToken.mockResolvedValue({
        _id: 'tkt-1',
        ticketCode: 'TKT-ABC12345',
        status: 'valid',
        seatNumber: 'A1',
      });
      mockTicketRepo.markCheckedInIfValid.mockResolvedValue({
        _id: 'tkt-1',
        ticketCode: 'TKT-ABC12345',
        status: 'checked_in',
        seatNumber: 'A1',
        checkedInAt: new Date(),
      });

      const result = await ticketService.verifyTicket('TKT-ABC12345', 'admin-1');

      expect(mockTicketRepo.markCheckedInIfValid).toHaveBeenCalledWith('tkt-1', 'admin-1');
      expect(result.status).toBe('checked_in');
    });

    it('throws 404 for unknown ticket code', async () => {
      mockTicketRepo.findByCodeOrToken.mockResolvedValue(null);

      await expect(ticketService.verifyTicket('TKT-FAKE', 'admin-1')).rejects.toMatchObject({
        statusCode: 404,
      });
    });

    it('throws 400 when ticket is cancelled', async () => {
      mockTicketRepo.findByCodeOrToken.mockResolvedValue({
        _id: 'tkt-1',
        status: 'cancelled',
      });

      await expect(ticketService.verifyTicket('TKT-1', 'admin-1')).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('throws 409 when ticket is already checked in', async () => {
      mockTicketRepo.findByCodeOrToken.mockResolvedValue({
        _id: 'tkt-1',
        status: 'checked_in',
        checkedInAt: new Date(),
      });

      await expect(ticketService.verifyTicket('TKT-1', 'admin-1')).rejects.toMatchObject({
        statusCode: 409,
      });
    });
  });
});
