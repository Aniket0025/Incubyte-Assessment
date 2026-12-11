const BookingService = require('../../src/services/booking.service');

describe('BookingService Seat Selection (Unit)', () => {
  let mockBookingRepo;
  let mockEventRepo;
  let bookingService;

  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);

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
      reserveSpecificSeats: jest.fn(),
      incrementSeats: jest.fn(),
    };
    bookingService = new BookingService(mockBookingRepo, mockEventRepo);
  });

  it('books specific seatNumbers, computes totalPrice, and persists seatNumbers on booking', async () => {
    mockEventRepo.findById.mockResolvedValue({
      _id: 'evt-1',
      ticketPrice: 90,
      seatsAvailable: 10,
      bookedSeats: ['A1'],
      dateTime: futureDate,
    });
    mockEventRepo.reserveSpecificSeats.mockResolvedValue({
      _id: 'evt-1',
      seatsAvailable: 8,
      bookedSeats: ['A1', 'A2', 'A3'],
    });
    mockBookingRepo.create.mockImplementation(async (data) => ({ _id: 'bkg-1', ...data }));

    const booking = await bookingService.bookTickets('user-1', 'evt-1', 2, ['a2', 'A3']);

    expect(mockEventRepo.reserveSpecificSeats).toHaveBeenCalledWith(
      'evt-1',
      ['A2', 'A3'],
      expect.any(Date)
    );
    expect(mockBookingRepo.create).toHaveBeenCalledWith(
      expect.objectContaining({
        tickets: 2,
        seatNumbers: ['A2', 'A3'],
        totalPrice: 180,
      })
    );
    expect(booking.seatNumbers).toEqual(['A2', 'A3']);
  });

  it('rejects duplicate seatNumbers in the same request with 400', async () => {
    await expect(
      bookingService.bookTickets('user-1', 'evt-1', 2, ['A1', 'A1'])
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(mockEventRepo.reserveSpecificSeats).not.toHaveBeenCalled();
  });

  it('rejects out-of-bounds seat numbers beyond event capacity with 400', async () => {
    mockEventRepo.findById.mockResolvedValue({
      _id: 'evt-1',
      ticketPrice: 50,
      seatsAvailable: 5,
      bookedSeats: [],
      dateTime: futureDate,
    });

    await expect(
      bookingService.bookTickets('user-1', 'evt-1', 1, ['Z9'])
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(mockEventRepo.reserveSpecificSeats).not.toHaveBeenCalled();
  });

  it('throws 409 when any selected seat is already booked', async () => {
    mockEventRepo.findById.mockResolvedValue({
      _id: 'evt-1',
      ticketPrice: 50,
      seatsAvailable: 9,
      bookedSeats: ['A1'],
      dateTime: futureDate,
    });
    mockEventRepo.reserveSpecificSeats.mockResolvedValue(null);

    await expect(
      bookingService.bookTickets('user-1', 'evt-1', 2, ['A1', 'A2'])
    ).rejects.toMatchObject({ statusCode: 409 });
  });

  it('returns seat map with available and booked statuses', async () => {
    mockEventRepo.findById.mockResolvedValue({
      _id: 'evt-1',
      eventCode: 'CON-01',
      name: 'Acoustic Evening',
      seatsAvailable: 3,
      bookedSeats: ['A2'],
    });

    const seatMap = await bookingService.getEventSeatMap('evt-1');

    expect(seatMap.totalSeats).toBe(4);
    expect(seatMap.seatsAvailable).toBe(3);
    expect(seatMap.seats).toEqual([
      { seatNumber: 'A1', row: 'A', number: 1, status: 'available' },
      { seatNumber: 'A2', row: 'A', number: 2, status: 'booked' },
      { seatNumber: 'A3', row: 'A', number: 3, status: 'available' },
      { seatNumber: 'A4', row: 'A', number: 4, status: 'available' },
    ]);
  });
});
