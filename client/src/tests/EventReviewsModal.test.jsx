import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AuthContext } from '../context/authContext';
import EventReviewsModal from '../components/reviews/EventReviewsModal';
import { reviewApi } from '../api/reviewApi';

vi.mock('../api/reviewApi', () => ({
  reviewApi: {
    getEventReviews: vi.fn(),
    createReview: vi.fn(),
    updateReview: vi.fn(),
    deleteReview: vi.fn(),
  },
}));

describe('EventReviewsModal', () => {
  const sampleEvent = {
    _id: 'evt-1',
    eventCode: 'CON-2026-01',
    name: 'Midnight Brass Ensemble',
    averageRating: 4.5,
    reviewCount: 2,
  };

  const renderModal = (user = { id: 'user-1', name: 'Alice', role: 'user' }, onRatingUpdated = vi.fn()) => {
    return render(
      <AuthContext.Provider
        value={{
          user,
          token: 'fake-token',
          isAuthenticated: true,
          isAdmin: user.role === 'admin',
          loginSession: vi.fn(),
          logout: vi.fn(),
        }}
      >
        <EventReviewsModal
          event={sampleEvent}
          isOpen
          onClose={vi.fn()}
          onRatingUpdated={onRatingUpdated}
        />
      </AuthContext.Provider>
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads and displays rating summary, distribution, and reviews', async () => {
    reviewApi.getEventReviews.mockResolvedValue({
      eventId: 'evt-1',
      averageRating: 4.5,
      reviewCount: 2,
      distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 1 },
      reviews: [
        {
          _id: 'rev-2',
          user: { _id: 'user-2', name: 'Bob', role: 'user' },
          rating: 5,
          title: 'Sublime evening',
          comment: 'Acoustics were crystal clear.',
          createdAt: new Date().toISOString(),
        },
      ],
    });

    renderModal();

    expect(await screen.findByText('4.5')).toBeInTheDocument();
    expect(screen.getByText('2 reviews')).toBeInTheDocument();
    expect(screen.getByText('Sublime evening')).toBeInTheDocument();
    expect(screen.getByText('Acoustics were crystal clear.')).toBeInTheDocument();
  });

  it('submits a new review and triggers onRatingUpdated', async () => {
    const onRatingUpdated = vi.fn();
    reviewApi.getEventReviews
      .mockResolvedValueOnce({
        eventId: 'evt-1',
        averageRating: 0,
        reviewCount: 0,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        reviews: [],
      })
      .mockResolvedValueOnce({
        eventId: 'evt-1',
        averageRating: 4,
        reviewCount: 1,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 0 },
        reviews: [
          {
            _id: 'rev-1',
            user: { _id: 'user-1', name: 'Alice', role: 'user' },
            rating: 4,
            title: 'Great atmosphere',
            comment: 'Really loved the brass arrangement.',
            createdAt: new Date().toISOString(),
          },
        ],
      });

    reviewApi.createReview.mockResolvedValue({
      averageRating: 4,
      reviewCount: 1,
    });

    renderModal({ id: 'user-1', name: 'Alice', role: 'user' }, onRatingUpdated);

    await screen.findByText(/no reviews yet/i);

    fireEvent.click(screen.getByRole('button', { name: 'Rate 4 stars' }));
    fireEvent.change(screen.getByLabelText(/headline/i), {
      target: { value: 'Great atmosphere' },
    });
    fireEvent.change(screen.getByLabelText(/your review/i), {
      target: { value: 'Really loved the brass arrangement.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /submit review/i }));

    await waitFor(() => {
      expect(reviewApi.createReview).toHaveBeenCalledWith('evt-1', {
        rating: 4,
        title: 'Great atmosphere',
        comment: 'Really loved the brass arrangement.',
      });
    });

    expect(onRatingUpdated).toHaveBeenCalledWith('evt-1', {
      averageRating: 4,
      reviewCount: 1,
    });
  });
});
