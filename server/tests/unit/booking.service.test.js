const BookingService = require('../../src/services/booking.service');

describe('BookingService (Unit)', () => {
  let mockBookingRepo;
  let mockEventRepo;
  let bookingService;

  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 2 * 60 * 60 * 1000);

  beforeEach(() => {
    mockBookingRepo = {
      create: jest.fn(),
      findByUser: jest.fn(),
      findById: jest.fn(),
      markCancelledIfConfirmed: jest.fn(),
    };
    mockEventRepo = {
      findById: jest.fn(),
      decrementSeatsIfAvailable: jest.fn(),
      incrementSeats: jest.fn(),
    };
    bookingService = new BookingService(mockBookingRepo, mockEventRepo);
  });

  describe('bookTickets', () => {
    it('books valid tickets, calculates totalPrice at booking time, and decrements seats', async () => {
      const event = {
        _id: 'evt-1',
        ticketPrice: 75,
        seatsAvailable: 10,
        dateTime: futureDate,
      };
      mockEventRepo.findById.mockResolvedValue(event);
      mockEventRepo.decrementSeatsIfAvailable.mockResolvedValue({
        ...event,
        seatsAvailable: 7,
      });
      mockBookingRepo.create.mockImplementation(async (data) => ({
        _id: 'bkg-1',
        ...data,
      }));

      const booking = await bookingService.bookTickets('user-1', 'evt-1', 3);

      expect(mockEventRepo.decrementSeatsIfAvailable).toHaveBeenCalledWith(
        'evt-1',
        3,
        expect.any(Date)
      );
      expect(mockBookingRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          user: 'user-1',
          event: 'evt-1',
          tickets: 3,
          totalPrice: 225,
          status: 'confirmed',
          bookedAt: expect.any(Date),
        })
      );
      expect(booking.totalPrice).toBe(225);
    });

    it.each([0, -2, 1.5, NaN, '2', null, 6])(
      'rejects invalid ticket count (%p) without touching seatsAvailable',
      async (invalidTickets) => {
        await expect(
          bookingService.bookTickets('user-1', 'evt-1', invalidTickets)
        ).rejects.toMatchObject({ statusCode: 400 });

        expect(mockEventRepo.decrementSeatsIfAvailable).not.toHaveBeenCalled();
        expect(mockBookingRepo.create).not.toHaveBeenCalled();
      }
    );

    it('rejects booking when user already holds confirmed tickets totaling over 5 for the event', async () => {
      mockBookingRepo.countConfirmedTicketsByUserAndEvent = jest.fn().mockResolvedValue(3);
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        ticketPrice: 50,
        seatsAvailable: 20,
        dateTime: futureDate,
      });

      await expect(
        bookingService.bookTickets('user-1', 'evt-1', 3)
      ).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(mockEventRepo.decrementSeatsIfAvailable).not.toHaveBeenCalled();
      expect(mockBookingRepo.create).not.toHaveBeenCalled();
    });

    it('rejects booking a past event with 400 and does not change seats', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-past',
        ticketPrice: 50,
        seatsAvailable: 20,
        dateTime: pastDate,
      });

      await expect(
        bookingService.bookTickets('user-1', 'evt-past', 2)
      ).rejects.toMatchObject({
        statusCode: 400,
        message: 'Cannot book tickets for an event that has already started',
      });
      expect(mockEventRepo.decrementSeatsIfAvailable).not.toHaveBeenCalled();
    });

    it('rejects booking when requested tickets exceed seatsAvailable', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        ticketPrice: 50,
        seatsAvailable: 2,
        dateTime: futureDate,
      });
      mockEventRepo.decrementSeatsIfAvailable.mockResolvedValue(null);

      await expect(
        bookingService.bookTickets('user-1', 'evt-1', 5)
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Not enough seats available for this booking',
      });
      expect(mockBookingRepo.create).not.toHaveBeenCalled();
    });

    it('throws 404 if event does not exist', async () => {
      mockEventRepo.findById.mockResolvedValue(null);

      await expect(
        bookingService.bookTickets('user-1', 'missing', 1)
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('addSeats', () => {
    it('adds positive integer seats to an event', async () => {
      mockEventRepo.incrementSeats.mockResolvedValue({
        _id: 'evt-1',
        seatsAvailable: 70,
      });

      const updated = await bookingService.addSeats('evt-1', 50);

      expect(mockEventRepo.incrementSeats).toHaveBeenCalledWith('evt-1', 50);
      expect(updated.seatsAvailable).toBe(70);
    });

    it.each([0, -10, 2.5, '10'])('rejects invalid seat additions (%p)', async (invalidSeats) => {
      await expect(bookingService.addSeats('evt-1', invalidSeats)).rejects.toMatchObject({
        statusCode: 400,
      });
      expect(mockEventRepo.incrementSeats).not.toHaveBeenCalled();
    });

    it('throws 404 when adding seats to a missing event', async () => {
      mockEventRepo.incrementSeats.mockResolvedValue(null);

      await expect(bookingService.addSeats('missing', 10)).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('cancelBooking', () => {
    it('cancels booking for owner before event starts and restores seats', async () => {
      mockBookingRepo.findById.mockResolvedValue({
        _id: 'bkg-1',
        user: 'user-1',
        event: { _id: 'evt-1', dateTime: futureDate },
        tickets: 4,
        status: 'confirmed',
      });
      mockBookingRepo.markCancelledIfConfirmed.mockResolvedValue({
        _id: 'bkg-1',
        status: 'cancelled',
      });
      mockEventRepo.incrementSeats.mockResolvedValue({
        _id: 'evt-1',
        seatsAvailable: 24,
      });

      const result = await bookingService.cancelBooking('bkg-1', 'user-1');

      expect(mockBookingRepo.markCancelledIfConfirmed).toHaveBeenCalledWith('bkg-1');
      expect(mockEventRepo.incrementSeats).toHaveBeenCalledWith('evt-1', 4);
      expect(result.status).toBe('cancelled');
    });

    it('throws 403 if another user tries to cancel the booking', async () => {
      mockBookingRepo.findById.mockResolvedValue({
        _id: 'bkg-1',
        user: 'user-1',
        event: { _id: 'evt-1', dateTime: futureDate },
        tickets: 2,
        status: 'confirmed',
      });

      await expect(bookingService.cancelBooking('bkg-1', 'other-user')).rejects.toMatchObject({
        statusCode: 403,
      });
      expect(mockEventRepo.incrementSeats).not.toHaveBeenCalled();
    });

    it('throws 400 when trying to cancel after event has started', async () => {
      mockBookingRepo.findById.mockResolvedValue({
        _id: 'bkg-1',
        user: 'user-1',
        event: { _id: 'evt-1', dateTime: pastDate },
        tickets: 2,
        status: 'confirmed',
      });

      await expect(bookingService.cancelBooking('bkg-1', 'user-1')).rejects.toMatchObject({
        statusCode: 400,
        message: 'Cannot cancel a booking after the event has started',
      });
      expect(mockEventRepo.incrementSeats).not.toHaveBeenCalled();
    });

    it('throws 409 when booking is already cancelled (no double cancellation)', async () => {
      mockBookingRepo.findById.mockResolvedValue({
        _id: 'bkg-1',
        user: 'user-1',
        event: { _id: 'evt-1', dateTime: futureDate },
        tickets: 2,
        status: 'cancelled',
      });

      await expect(bookingService.cancelBooking('bkg-1', 'user-1')).rejects.toMatchObject({
        statusCode: 409,
        message: 'Booking has already been cancelled',
      });
      expect(mockEventRepo.incrementSeats).not.toHaveBeenCalled();
    });
  });
});
