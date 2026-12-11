import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { AuthContext } from '../context/authContext';
import { PreferencesContext } from '../context/preferenceContext';
import { WaitlistContext } from '../context/waitlistContext';
import SavedEventsPage from '../pages/SavedEventsPage';

describe('SavedEventsPage', () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  const wishlistedEvent = {
    _id: 'evt-w1',
    eventCode: 'CON-101',
    name: 'Candlelight Quartet',
    venue: 'Chamber Hall',
    category: 'concert',
    dateTime: futureDate,
    ticketPrice: 70,
    seatsAvailable: 25,
  };

  const favoritedEvent = {
    _id: 'evt-f1',
    eventCode: 'THE-202',
    name: 'Classic Repertory Play',
    venue: 'Playhouse',
    category: 'theatre',
    dateTime: futureDate,
    ticketPrice: 55,
    seatsAvailable: 12,
  };

  const renderWithContext = (overrideValue = {}) => {
    const defaultValue = {
      wishlist: [wishlistedEvent],
      favorites: [favoritedEvent],
      wishlistIds: new Set(['evt-w1']),
      favoriteIds: new Set(['evt-f1']),
      loading: false,
      toggleWishlist: vi.fn().mockResolvedValue(false),
      toggleFavorite: vi.fn().mockResolvedValue(false),
      decrementSavedEventSeats: vi.fn(),
      ...overrideValue,
    };

    return render(
      <MemoryRouter>
        <AuthContext.Provider
          value={{
            user: { id: 'user-1', name: 'Alice', role: 'user' },
            token: 'fake-token',
            isAuthenticated: true,
            isAdmin: false,
            loginSession: vi.fn(),
            logout: vi.fn(),
          }}
        >
          <PreferencesContext.Provider value={defaultValue}>
            <WaitlistContext.Provider
              value={{
                waitlist: [],
                waitlistByEventId: new Map(),
                notifications: [],
                unreadCount: 0,
                loading: false,
                refreshWaitlistAndNotifications: vi.fn(),
                joinWaitlist: vi.fn(),
                leaveWaitlist: vi.fn(),
                markNotificationRead: vi.fn(),
                markAllNotificationsRead: vi.fn(),
              }}
            >
              <SavedEventsPage />
            </WaitlistContext.Provider>
          </PreferencesContext.Provider>
        </AuthContext.Provider>
      </MemoryRouter>
    );
  };

  it('switches between Wishlist and Favorites tabs and displays respective events', () => {
    renderWithContext();

    expect(screen.getByRole('heading', { name: 'Candlelight Quartet' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Classic Repertory Play' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /favorites \(1\)/i }));

    expect(screen.getByRole('heading', { name: 'Classic Repertory Play' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Candlelight Quartet' })).not.toBeInTheDocument();
  });

  it('renders empty state with link to upcoming events when list is empty', () => {
    renderWithContext({
      wishlist: [],
      favorites: [],
      wishlistIds: new Set(),
      favoriteIds: new Set(),
    });

    expect(screen.getByText(/your wishlist is empty/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore upcoming events/i })).toHaveAttribute(
      'href',
      '/'
    );
  });
});
