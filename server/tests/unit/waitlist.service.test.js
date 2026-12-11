const WaitlistService = require('../../src/services/waitlist.service');

describe('WaitlistService (Unit)', () => {
  let mockWaitlistRepo;
  let mockNotificationRepo;
  let mockEventRepo;
  let waitlistService;

  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000);

  beforeEach(() => {
    mockWaitlistRepo = {
      findByEventAndUser: jest.fn(),
      create: jest.fn(),
      reactivateEntry: jest.fn(),
      countAheadInQueue: jest.fn(),
      findByUser: jest.fn(),
      findByEvent: jest.fn(),
      findWaitingByEvent: jest.fn(),
      markNotified: jest.fn(),
      markCancelled: jest.fn(),
      markFulfilled: jest.fn(),
    };
    mockNotificationRepo = {
      createMany: jest.fn(),
      findByUser: jest.fn(),
      findById: jest.fn(),
      markRead: jest.fn(),
      markAllRead: jest.fn(),
    };
    mockEventRepo = {
      findById: jest.fn(),
    };

    waitlistService = new WaitlistService(
      mockWaitlistRepo,
      mockNotificationRepo,
      mockEventRepo
    );
  });

  describe('joinWaitlist', () => {
    it('adds user to waitlist when upcoming event is sold out and returns queue position', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        eventCode: 'CON-01',
        name: 'Sold Out Show',
        dateTime: futureDate,
        seatsAvailable: 0,
      });
      mockWaitlistRepo.findByEventAndUser.mockResolvedValue(null);
      mockWaitlistRepo.create.mockResolvedValue({
        _id: 'wl-1',
        event: 'evt-1',
        user: 'user-1',
        ticketsRequested: 2,
        status: 'waiting',
        createdAt: new Date(),
      });
      mockWaitlistRepo.countAheadInQueue.mockResolvedValue(1);

      const result = await waitlistService.joinWaitlist('user-1', 'evt-1', 2);

      expect(mockWaitlistRepo.create).toHaveBeenCalledWith({
        user: 'user-1',
        event: 'evt-1',
        ticketsRequested: 2,
        status: 'waiting',
      });
      expect(result.position).toBe(2);
      expect(result.entry.status).toBe('waiting');
    });

    it('rejects joining waitlist when seats are still available (400)', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        seatsAvailable: 5,
      });

      await expect(waitlistService.joinWaitlist('user-1', 'evt-1', 1)).rejects.toMatchObject({
        statusCode: 400,
        message: 'Seats are currently available — book directly instead of joining the waitlist',
      });
    });

    it('rejects joining waitlist for a past event (400)', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-past',
        dateTime: pastDate,
        seatsAvailable: 0,
      });

      await expect(waitlistService.joinWaitlist('user-1', 'evt-past', 1)).rejects.toMatchObject({
        statusCode: 400,
      });
    });

    it('rejects duplicate active waitlist entry (409)', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        seatsAvailable: 0,
      });
      mockWaitlistRepo.findByEventAndUser.mockResolvedValue({
        _id: 'wl-1',
        status: 'waiting',
      });

      await expect(waitlistService.joinWaitlist('user-1', 'evt-1', 1)).rejects.toMatchObject({
        statusCode: 409,
      });
    });

    it('reactivates a previously cancelled entry when user rejoins', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        dateTime: futureDate,
        seatsAvailable: 0,
      });
      mockWaitlistRepo.findByEventAndUser.mockResolvedValue({
        _id: 'wl-1',
        status: 'cancelled',
      });
      mockWaitlistRepo.reactivateEntry.mockResolvedValue({
        _id: 'wl-1',
        status: 'waiting',
        ticketsRequested: 3,
        createdAt: new Date(),
      });
      mockWaitlistRepo.countAheadInQueue.mockResolvedValue(0);

      const result = await waitlistService.joinWaitlist('user-1', 'evt-1', 3);

      expect(mockWaitlistRepo.reactivateEntry).toHaveBeenCalledWith('wl-1', 3);
      expect(result.position).toBe(1);
    });
  });

  describe('notifyAvailableSeats', () => {
    it('notifies waiting patrons whose requested seats can be fulfilled and stores notifications', async () => {
      const event = {
        _id: 'evt-1',
        eventCode: 'CON-01',
        name: 'Sold Out Show',
        dateTime: futureDate,
        seatsAvailable: 3,
      };
      mockWaitlistRepo.findWaitingByEvent.mockResolvedValue([
        { _id: 'wl-1', user: 'user-1', ticketsRequested: 2 },
        { _id: 'wl-2', user: 'user-2', ticketsRequested: 5 }, // exceeds 3 seats
        { _id: 'wl-3', user: 'user-3', ticketsRequested: 1 },
      ]);
      mockWaitlistRepo.markNotified.mockResolvedValue({ modifiedCount: 2 });
      mockNotificationRepo.createMany.mockResolvedValue([]);

      const notifiedCount = await waitlistService.notifyAvailableSeats(event);

      expect(notifiedCount).toBe(2);
      expect(mockWaitlistRepo.markNotified).toHaveBeenCalledWith(['wl-1', 'wl-3']);
      expect(mockNotificationRepo.createMany).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            user: 'user-1',
            event: 'evt-1',
            type: 'waitlist_available',
            seatsAvailable: 3,
          }),
          expect.objectContaining({
            user: 'user-3',
            event: 'evt-1',
            type: 'waitlist_available',
            seatsAvailable: 3,
          }),
        ])
      );
    });

    it('skips notifications if event has 0 seats or already started', async () => {
      await expect(
        waitlistService.notifyAvailableSeats({
          _id: 'evt-1',
          dateTime: futureDate,
          seatsAvailable: 0,
        })
      ).resolves.toBe(0);

      await expect(
        waitlistService.notifyAvailableSeats({
          _id: 'evt-1',
          dateTime: pastDate,
          seatsAvailable: 10,
        })
      ).resolves.toBe(0);

      expect(mockWaitlistRepo.findWaitingByEvent).not.toHaveBeenCalled();
    });
  });
});
