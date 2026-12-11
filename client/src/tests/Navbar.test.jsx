import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import Navbar from '../components/common/Navbar';
import { ThemeProvider } from '../context/ThemeContext';
import { useAuth } from '../hooks/useAuth';
import { usePreferences } from '../hooks/usePreferences';
import { useWaitlist } from '../hooks/useWaitlist';

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));
vi.mock('../hooks/usePreferences', () => ({
  usePreferences: vi.fn(),
}));
vi.mock('../hooks/useWaitlist', () => ({
  useWaitlist: vi.fn(),
}));

describe('Navbar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePreferences.mockReturnValue({ wishlist: [{ _id: 'e1' }], favorites: [] });
    useWaitlist.mockReturnValue({
      waitlist: [{ _id: 'w1' }],
      notifications: [],
      unreadCount: 0,
      markNotificationRead: vi.fn(),
      markAllNotificationsRead: vi.fn(),
    });
  });

  it('renders clean pill navigation, badges, user initials chip, and hides Admin for standard users', () => {
    useAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: false,
      user: { name: 'Aniket Audumbar Yadav', role: 'user' },
      logout: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/bookings']}>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /events/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /calendar/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /saved/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /waitlist/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /bookings/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();

    expect(screen.getByText('AY')).toBeInTheDocument();
    expect(screen.getByText('Aniket Audumbar Yadav')).toBeInTheDocument();
  });

  it('shows Admin link for admins and opens mobile navigation drawer on toggle', () => {
    const logout = vi.fn();
    useAuth.mockReturnValue({
      isAuthenticated: true,
      isAdmin: true,
      user: { name: 'Box Office Admin', role: 'admin' },
      logout,
    });

    render(
      <MemoryRouter initialEntries={['/']}>
        <Navbar />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: /admin/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /toggle navigation/i }));
    expect(screen.getByRole('navigation', { name: /mobile navigation/i })).toBeInTheDocument();

    const signOutButtons = screen.getAllByRole('button', { name: /sign out/i });
    fireEvent.click(signOutButtons[0]);
    expect(logout).toHaveBeenCalledTimes(1);
  });

  it('toggles between dark mode and light mode from the Navbar theme button', () => {
    window.localStorage.clear();
    document.documentElement.classList.remove('dark');
    useAuth.mockReturnValue({
      isAuthenticated: false,
      isAdmin: false,
      user: null,
      logout: vi.fn(),
    });

    render(
      <ThemeProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Navbar />
        </MemoryRouter>
      </ThemeProvider>
    );

    const toggleBtn = screen.getByRole('button', { name: /switch to dark mode/i });
    fireEvent.click(toggleBtn);
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.getByRole('button', { name: /switch to light mode/i })).toBeInTheDocument();
  });
});
