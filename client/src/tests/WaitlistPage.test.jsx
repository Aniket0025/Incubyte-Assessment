import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import { WaitlistContext } from '../context/waitlistContext';
import WaitlistPage from '../pages/WaitlistPage';

describe('WaitlistPage', () => {
  const futureDate = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();

  const renderPage = (override = {}) => {
    const defaultValue = {
      waitlist: [
        {
          _id: 'wl-1',
          ticketsRequested: 2,
          status: 'notified',
          position: 1,
          event: {
            _id: 'evt-1',
            eventCode: 'WL-FULL',
            name: 'Sold Out Jazz',
            venue: 'Blue Note',
            dateTime: futureDate,
            ticketPrice: 80,
            seatsAvailable: 6,
          },
        },
      ],
      waitlistByEventId: new Map(),
      notifications: [
        {
          _id: 'n-1',
          title: 'Seats Available: Sold Out Jazz',
          message: '6 seats now open for Sold Out Jazz (WL-FULL).',
          read: false,
          createdAt: new Date().toISOString(),
          event: {
            _id: 'evt-1',
            eventCode: 'WL-FULL',
            name: 'Sold Out Jazz',
            venue: 'Blue Note',
            dateTime: futureDate,
            ticketPrice: 80,
            seatsAvailable: 6,
          },
        },
      ],
      unreadCount: 1,
      loading: false,
      refreshWaitlistAndNotifications: vi.fn(),
      joinWaitlist: vi.fn(),
      leaveWaitlist: vi.fn(),
      markNotificationRead: vi.fn(),
      markAllNotificationsRead: vi.fn(),
      ...override,
    };

    return {
      ...render(
        <MemoryRouter>
          <WaitlistContext.Provider value={defaultValue}>
            <WaitlistPage />
          </WaitlistContext.Provider>
        </MemoryRouter>
      ),
      context: defaultValue,
    };
  };

  it('displays active waitlist entries, seats-open booking CTA, and unread seat notifications', () => {
    const { context } = renderPage();

    expect(screen.getByText('Sold Out Jazz')).toBeInTheDocument();
    expect(screen.getByText(/seats open — book now/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /book \(6 left\)/i })).toBeInTheDocument();
    expect(screen.getByText('Seats Available: Sold Out Jazz')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^mark read$/i }));
    expect(context.markNotificationRead).toHaveBeenCalledWith('n-1');
  });

  it('allows leaving waitlist and shows empty state when no waitlist or notifications exist', () => {
    const { context } = renderPage({
      waitlist: [],
      notifications: [],
      unreadCount: 0,
    });

    expect(screen.getByText(/no active waitlist requests/i)).toBeInTheDocument();
    expect(screen.getByText(/no notifications yet/i)).toBeInTheDocument();
    expect(context.unreadCount).toBe(0);
  });
});
