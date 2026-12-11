const ReviewService = require('../../src/services/review.service');

describe('ReviewService (Unit)', () => {
  let mockReviewRepo;
  let mockEventRepo;
  let reviewService;

  const sampleEvent = {
    _id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Midnight Brass Ensemble',
  };

  beforeEach(() => {
    mockReviewRepo = {
      findByEvent: jest.fn(),
      findById: jest.fn(),
      findByEventAndUser: jest.fn(),
      create: jest.fn(),
      updateById: jest.fn(),
      deleteById: jest.fn(),
      getRatingStats: jest.fn(),
    };
    mockEventRepo = {
      findById: jest.fn(),
      updateRatingStats: jest.fn(),
    };
    reviewService = new ReviewService(mockReviewRepo, mockEventRepo);
  });

  describe('getEventReviews', () => {
    it('returns reviews and rating breakdown for an existing event', async () => {
      mockEventRepo.findById.mockResolvedValue(sampleEvent);
      mockReviewRepo.findByEvent.mockResolvedValue([
        { _id: 'rev-1', rating: 5, comment: 'Wonderful performance' },
        { _id: 'rev-2', rating: 4, comment: 'Great acoustics' },
      ]);
      mockReviewRepo.getRatingStats.mockResolvedValue({
        averageRating: 4.5,
        reviewCount: 2,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
      });

      const result = await reviewService.getEventReviews('evt-1');

      expect(result.averageRating).toBe(4.5);
      expect(result.reviewCount).toBe(2);
      expect(result.reviews).toHaveLength(2);
      expect(result.distribution[5]).toBe(1);
    });

    it('throws 404 when event does not exist', async () => {
      mockEventRepo.findById.mockResolvedValue(null);

      await expect(reviewService.getEventReviews('missing')).rejects.toMatchObject({
        statusCode: 404,
      });
    });
  });

  describe('createReview', () => {
    it('creates review, recalculates event rating stats, and returns updated summary', async () => {
      mockEventRepo.findById.mockResolvedValue(sampleEvent);
      mockReviewRepo.findByEventAndUser.mockResolvedValue(null);
      mockReviewRepo.create.mockResolvedValue({
        _id: 'rev-1',
        event: 'evt-1',
        user: 'user-1',
        rating: 5,
        title: 'Unforgettable night',
        comment: 'Standing ovation from start to finish.',
      });
      mockReviewRepo.getRatingStats.mockResolvedValue({
        averageRating: 5,
        reviewCount: 1,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
      });

      const result = await reviewService.createReview('user-1', 'evt-1', {
        rating: 5,
        title: '  Unforgettable night ',
        comment: '  Standing ovation from start to finish. ',
      });

      expect(mockReviewRepo.create).toHaveBeenCalledWith({
        user: 'user-1',
        event: 'evt-1',
        rating: 5,
        title: 'Unforgettable night',
        comment: 'Standing ovation from start to finish.',
      });
      expect(mockEventRepo.updateRatingStats).toHaveBeenCalledWith('evt-1', {
        averageRating: 5,
        reviewCount: 1,
      });
      expect(result.averageRating).toBe(5);
      expect(result.reviewCount).toBe(1);
    });

    it('rejects duplicate review by the same user on the same event with 409', async () => {
      mockEventRepo.findById.mockResolvedValue(sampleEvent);
      mockReviewRepo.findByEventAndUser.mockResolvedValue({ _id: 'existing-rev' });

      await expect(
        reviewService.createReview('user-1', 'evt-1', {
          rating: 4,
          comment: 'Trying a second review',
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'You have already reviewed this event',
      });
      expect(mockReviewRepo.create).not.toHaveBeenCalled();
    });

    it.each([0, 6, 3.5, '5', null])('rejects invalid rating (%p) with 400', async (badRating) => {
      await expect(
        reviewService.createReview('user-1', 'evt-1', {
          rating: badRating,
          comment: 'Valid comment here',
        })
      ).rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('updateReview', () => {
    it('allows author to update their review and recalculates stats', async () => {
      mockReviewRepo.findById.mockResolvedValue({
        _id: 'rev-1',
        user: { _id: 'user-1' },
        event: 'evt-1',
        rating: 3,
        comment: 'Original comment',
      });
      mockReviewRepo.updateById.mockResolvedValue({
        _id: 'rev-1',
        event: 'evt-1',
        rating: 5,
        comment: 'Updated after encore!',
      });
      mockReviewRepo.getRatingStats.mockResolvedValue({
        averageRating: 5,
        reviewCount: 1,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
      });

      const result = await reviewService.updateReview('rev-1', 'user-1', {
        rating: 5,
        comment: 'Updated after encore!',
      });

      expect(mockEventRepo.updateRatingStats).toHaveBeenCalledWith('evt-1', {
        averageRating: 5,
        reviewCount: 1,
      });
      expect(result.review.rating).toBe(5);
    });

    it('forbids another user from editing someone else review (403)', async () => {
      mockReviewRepo.findById.mockResolvedValue({
        _id: 'rev-1',
        user: { _id: 'user-1' },
        event: 'evt-1',
      });

      await expect(
        reviewService.updateReview('rev-1', 'other-user', { rating: 1, comment: 'Tampered' })
      ).rejects.toMatchObject({ statusCode: 403 });
    });
  });

  describe('deleteReview', () => {
    it('allows author or admin to delete review and recalculates stats', async () => {
      mockReviewRepo.findById.mockResolvedValue({
        _id: 'rev-1',
        user: { _id: 'user-1' },
        event: 'evt-1',
      });
      mockReviewRepo.deleteById.mockResolvedValue({ _id: 'rev-1' });
      mockReviewRepo.getRatingStats.mockResolvedValue({
        averageRating: 0,
        reviewCount: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      });

      const result = await reviewService.deleteReview('rev-1', {
        userId: 'admin-99',
        role: 'admin',
      });

      expect(mockReviewRepo.deleteById).toHaveBeenCalledWith('rev-1');
      expect(mockEventRepo.updateRatingStats).toHaveBeenCalledWith('evt-1', {
        averageRating: 0,
        reviewCount: 0,
      });
      expect(result.reviewCount).toBe(0);
    });

    it('forbids non-author non-admin users from deleting a review (403)', async () => {
      mockReviewRepo.findById.mockResolvedValue({
        _id: 'rev-1',
        user: { _id: 'user-1' },
        event: 'evt-1',
      });

      await expect(
        reviewService.deleteReview('rev-1', { userId: 'other-user', role: 'user' })
      ).rejects.toMatchObject({ statusCode: 403 });
      expect(mockReviewRepo.deleteById).not.toHaveBeenCalled();
    });
  });
});
