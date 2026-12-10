const EventService = require('../../src/services/event.service');

describe('EventService (Unit)', () => {
  let mockEventRepo;
  let eventService;

  const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  beforeEach(() => {
    mockEventRepo = {
      findByEventCode: jest.fn(),
      create: jest.fn(),
      findUpcoming: jest.fn(),
      findAll: jest.fn(),
      search: jest.fn(),
      findById: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
    };
    eventService = new EventService(mockEventRepo);
  });

  describe('createEvent', () => {
    it('normalizes eventCode and creates an event when code is unique', async () => {
      mockEventRepo.findByEventCode.mockResolvedValue(null);
      mockEventRepo.create.mockImplementation(async (data) => ({
        _id: 'evt-1',
        ...data,
      }));

      const payload = {
        eventCode: '  con-2026-01 ',
        name: 'Symphony Night',
        venue: 'Grand Hall',
        category: 'Concert',
        dateTime: futureDate,
        ticketPrice: 75,
        seatsAvailable: 120,
      };

      const created = await eventService.createEvent(payload, 'admin-1');

      expect(mockEventRepo.findByEventCode).toHaveBeenCalledWith('CON-2026-01');
      expect(mockEventRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          eventCode: 'CON-2026-01',
          name: 'Symphony Night',
          venue: 'Grand Hall',
          category: 'concert',
          ticketPrice: 75,
          seatsAvailable: 120,
          createdBy: 'admin-1',
        })
      );
      expect(created._id).toBe('evt-1');
    });

    it('rejects duplicate eventCode with 409 Conflict', async () => {
      mockEventRepo.findByEventCode.mockResolvedValue({
        _id: 'existing-evt',
        eventCode: 'CON-2026-01',
      });

      await expect(
        eventService.createEvent(
          {
            eventCode: 'con-2026-01',
            name: 'Duplicate Event',
            venue: 'Hall B',
            category: 'concert',
            dateTime: futureDate,
            ticketPrice: 50,
            seatsAvailable: 50,
          },
          'admin-1'
        )
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'An event with code "CON-2026-01" already exists',
      });

      expect(mockEventRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('getUpcomingEvents', () => {
    it('delegates to repository findUpcoming with current timestamp', async () => {
      const mockList = [{ _id: 'e1', name: 'Future Show' }];
      mockEventRepo.findUpcoming.mockResolvedValue(mockList);

      const events = await eventService.getUpcomingEvents();

      expect(mockEventRepo.findUpcoming).toHaveBeenCalledWith(expect.any(Date));
      expect(events).toEqual(mockList);
    });
  });

  describe('searchEvents', () => {
    it('builds normalized filter criteria and delegates to repository search', async () => {
      mockEventRepo.search.mockResolvedValue([]);

      await eventService.searchEvents({
        name: 'Jazz',
        venue: 'Blue Note',
        category: 'Concert',
        startDate: '2026-01-01',
        endDate: '2026-12-31',
        minPrice: '20',
        maxPrice: '150',
      });

      expect(mockEventRepo.search).toHaveBeenCalledWith({
        name: 'Jazz',
        venue: 'Blue Note',
        category: 'concert',
        startDate: new Date('2026-01-01'),
        endDate: new Date('2026-12-31'),
        minPrice: 20,
        maxPrice: 150,
        q: undefined,
      });
    });
  });

  describe('updateEvent', () => {
    it('updates an existing event when eventCode is unchanged or unique', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        eventCode: 'CON-2026-01',
      });
      mockEventRepo.findByEventCode.mockResolvedValue({
        _id: 'evt-1',
        eventCode: 'CON-2026-01',
      });
      mockEventRepo.updateById.mockResolvedValue({
        _id: 'evt-1',
        eventCode: 'CON-2026-01',
        name: 'Updated Name',
      });

      const updated = await eventService.updateEvent('evt-1', {
        eventCode: 'con-2026-01',
        name: 'Updated Name',
      });

      expect(updated.name).toBe('Updated Name');
    });

    it('rejects updating eventCode to a code owned by a different event (409)', async () => {
      mockEventRepo.findById.mockResolvedValue({
        _id: 'evt-1',
        eventCode: 'CON-2026-01',
      });
      mockEventRepo.findByEventCode.mockResolvedValue({
        _id: 'evt-2',
        eventCode: 'CON-2026-02',
      });

      await expect(
        eventService.updateEvent('evt-1', { eventCode: 'CON-2026-02' })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'An event with code "CON-2026-02" already exists',
      });

      expect(mockEventRepo.updateById).not.toHaveBeenCalled();
    });

    it('throws 404 when updating non-existent event', async () => {
      mockEventRepo.findById.mockResolvedValue(null);

      await expect(
        eventService.updateEvent('missing-id', { name: 'Test' })
      ).rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('deleteEvent', () => {
    it('deletes existing event or throws 404 if not found', async () => {
      mockEventRepo.deleteById.mockResolvedValueOnce({ _id: 'evt-1' });
      await expect(eventService.deleteEvent('evt-1')).resolves.toEqual({ _id: 'evt-1' });

      mockEventRepo.deleteById.mockResolvedValueOnce(null);
      await expect(eventService.deleteEvent('missing')).rejects.toMatchObject({ statusCode: 404 });
    });
  });
});
