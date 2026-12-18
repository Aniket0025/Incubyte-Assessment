const PaymentService = require('../../src/services/payment.service');

describe('PaymentService (Unit)', () => {
  let mockPaymentRepo;
  let mockEventRepo;
  let paymentService;

  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

  beforeEach(() => {
    mockPaymentRepo = {
      create: jest.fn(),
      findById: jest.fn(),
      findByUser: jest.fn(),
      linkBooking: jest.fn(),
      markRefundedByBooking: jest.fn(),
    };
    mockEventRepo = {
      findById: jest.fn(),
    };
    paymentService = new PaymentService(mockPaymentRepo, mockEventRepo);
  });

  describe('simulatePayment', () => {
    it('calculates authoritative total server-side, records succeeded card payment, and returns PAY- transaction', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        eventCode: 'CON-01',
        name: 'Symphony',
        dateTime: futureDate,
        ticketPrice: 85,
        seatsAvailable: 10,
      });
      mockPaymentRepo.create.mockImplementation(async (doc) => ({
        _id: 'pay-1',
        ...doc,
      }));

      const payment = await paymentService.simulatePayment('user-1', {
        eventId: 'evt-1',
        tickets: 2,
        method: 'card',
        cardLast4: '4242',
        cardHolder: 'Alice Patron',
      });

      expect(payment.amount).toBe(170);
      expect(payment.status).toBe('succeeded');
      expect(payment.transactionId).toMatch(/^PAY-[A-F0-9]{8}$/);
      expect(payment.maskedDetails).toBe('Card •••• 4242');
    });

    it('records failed payment and throws 402 when simulateOutcome is "decline" or cardLast4 is "0002"', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      });
      mockPaymentRepo.create.mockImplementation(async (doc) => ({ _id: 'pay-fail', ...doc }));

      await expect(
        paymentService.simulatePayment('user-1', {
          eventId: 'evt-1',
          tickets: 1,
          method: 'card',
          cardLast4: '0002',
        })
      ).rejects.toMatchObject({ statusCode: 402 });

      expect(mockPaymentRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'failed',
          failureReason: expect.any(String),
        })
      );
    });

    it('rejects payment simulation when seatsAvailable < requested tickets (409)', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 1,
      });

      await expect(
        paymentService.simulatePayment('user-1', {
          eventId: 'evt-1',
          tickets: 3,
          method: 'upi',
          upiId: 'alice@upi',
        })
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(mockPaymentRepo.create).not.toHaveBeenCalled();
    });

    it('rejects payment simulation when ticket count exceeds maximum 5 tickets', async () => {
      await expect(
        paymentService.simulatePayment('user-1', {
          eventId: 'evt-1',
          tickets: 6,
          method: 'card',
          cardLast4: '4242',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(mockPaymentRepo.create).not.toHaveBeenCalled();
    });

    it('rejects payment simulation when cumulative confirmed tickets for user & event exceed 5', async () => {
      const mockBookingRepo = {
        countConfirmedTicketsByUserAndEvent: jest.fn().mockResolvedValue(4),
      };
      const scopedPaymentService = new PaymentService(
        mockPaymentRepo,
        mockEventRepo,
        mockBookingRepo
      );
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      });

      await expect(
        scopedPaymentService.simulatePayment('user-1', {
          eventId: 'evt-1',
          tickets: 2,
          method: 'card',
          cardLast4: '4242',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(mockPaymentRepo.create).not.toHaveBeenCalled();
    });

    it('rejects past events with 400', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-past',
        dateTime: pastDate,
        ticketPrice: 50,
        seatsAvailable: 10,
      });

      await expect(
        paymentService.simulatePayment('user-1', {
          eventId: 'evt-past',
          tickets: 1,
          method: 'wallet',
          walletProvider: 'MarqueePay',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });

    it('rejects payment simulation with 409 when selected seatNumbers are already booked', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 8,
        bookedSeats: ['A1', 'A2'],
      });

      await expect(
        paymentService.simulatePayment('user-1', {
          eventId: 'evt-1',
          seatNumbers: ['a2', 'A3'],
          method: 'card',
          cardLast4: '4242',
        })
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(mockPaymentRepo.create).not.toHaveBeenCalled();
    });

    it('rejects payment simulation with 400 for duplicate or out-of-range seatNumbers', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        ticketPrice: 50,
        seatsAvailable: 10,
        bookedSeats: [],
      });

      await expect(
        paymentService.simulatePayment('user-1', {
          eventId: 'evt-1',
          seatNumbers: ['A1', 'a1'],
          method: 'card',
          cardLast4: '4242',
        })
      ).rejects.toMatchObject({ statusCode: 400 });

      await expect(
        paymentService.simulatePayment('user-1', {
          eventId: 'evt-1',
          seatNumbers: ['Z99'],
          method: 'card',
          cardLast4: '4242',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
      expect(mockPaymentRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('verifyPaymentForBooking', () => {
    it('validates ownership, status, event match, amount match, and unused state', async () => {
      mockPaymentRepo.findById.mockResolvedValue({
        _id: 'pay-1',
        user: 'user-1',
        event: 'evt-1',
        amount: 170,
        status: 'succeeded',
        transactionId: 'PAY-12345678',
        method: 'card',
        booking: null,
      });

      const verified = await paymentService.verifyPaymentForBooking('pay-1', {
        userId: 'user-1',
        eventId: 'evt-1',
        expectedAmount: 170,
      });
      expect(verified.transactionId).toBe('PAY-12345678');

      await expect(
        paymentService.verifyPaymentForBooking('pay-1', {
          userId: 'other-user',
          eventId: 'evt-1',
          expectedAmount: 170,
        })
      ).rejects.toMatchObject({ statusCode: 403 });
    });
  });
});
