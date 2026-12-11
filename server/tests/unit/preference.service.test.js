const PreferenceService = require('../../src/services/preference.service');

describe('PreferenceService (Unit)', () => {
  let mockUserRepo;
  let mockEventRepo;
  let preferenceService;

  const sampleEvent = {
    _id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Midnight Brass Ensemble',
  };

  beforeEach(() => {
    mockUserRepo = {
      getSavedEvents: jest.fn(),
      addToSavedList: jest.fn(),
      removeFromSavedList: jest.fn(),
    };
    mockEventRepo = {
      findById: jest.fn(),
    };
    preferenceService = new PreferenceService(mockUserRepo, mockEventRepo);
  });

  describe('getPreferences', () => {
    it('returns user wishlist and favorites arrays', async () => {
      mockUserRepo.getSavedEvents.mockResolvedValue({
        wishlist: [sampleEvent],
        favorites: [],
      });

      const result = await preferenceService.getPreferences('user-1');

      expect(mockUserRepo.getSavedEvents).toHaveBeenCalledWith('user-1');
      expect(result).toEqual({
        wishlist: [sampleEvent],
        favorites: [],
      });
    });

    it('throws 404 when user is not found', async () => {
      mockUserRepo.getSavedEvents.mockResolvedValue(null);

      await expect(preferenceService.getPreferences('missing')).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('addEvent', () => {
    it('adds an existing event to wishlist', async () => {
      mockEventRepo.findById.mockResolvedValue(sampleEvent);
      mockUserRepo.addToSavedList.mockResolvedValue({
        wishlist: [sampleEvent],
        favorites: [],
      });

      const result = await preferenceService.addEvent('user-1', 'wishlist', 'evt-1');

      expect(mockEventRepo.findById).toHaveBeenCalledWith('evt-1');
      expect(mockUserRepo.addToSavedList).toHaveBeenCalledWith('user-1', 'wishlist', 'evt-1');
      expect(result.wishlist).toHaveLength(1);
    });

    it('adds an existing event to favorites', async () => {
      mockEventRepo.findById.mockResolvedValue(sampleEvent);
      mockUserRepo.addToSavedList.mockResolvedValue({
        wishlist: [],
        favorites: [sampleEvent],
      });

      const result = await preferenceService.addEvent('user-1', 'favorites', 'evt-1');

      expect(mockUserRepo.addToSavedList).toHaveBeenCalledWith('user-1', 'favorites', 'evt-1');
      expect(result.favorites).toHaveLength(1);
    });

    it('throws 400 for an unsupported list type', async () => {
      await expect(
        preferenceService.addEvent('user-1', 'bookmarks', 'evt-1')
      ).rejects.toMatchObject({ statusCode: 400 });

      expect(mockEventRepo.findById).not.toHaveBeenCalled();
    });

    it('throws 404 when event does not exist', async () => {
      mockEventRepo.findById.mockResolvedValue(null);

      await expect(
        preferenceService.addEvent('user-1', 'wishlist', 'missing-evt')
      ).rejects.toMatchObject({ statusCode: 404 });

      expect(mockUserRepo.addToSavedList).not.toHaveBeenCalled();
    });
  });

  describe('removeEvent', () => {
    it('removes event from specified saved list', async () => {
      mockUserRepo.removeFromSavedList.mockResolvedValue({
        wishlist: [],
        favorites: [],
      });

      const result = await preferenceService.removeEvent('user-1', 'favorites', 'evt-1');

      expect(mockUserRepo.removeFromSavedList).toHaveBeenCalledWith(
        'user-1',
        'favorites',
        'evt-1'
      );
      expect(result).toEqual({ wishlist: [], favorites: [] });
    });

    it('throws 400 for invalid list type on removal', async () => {
      await expect(
        preferenceService.removeEvent('user-1', 'invalid', 'evt-1')
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });
});
