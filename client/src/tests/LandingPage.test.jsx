import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LandingPage from '../pages/LandingPage';
import { useAuth } from '../hooks/useAuth';

vi.mock('../hooks/useAuth', () => ({
  useAuth: vi.fn(),
}));

describe('LandingPage', () => {
  beforeEach(() => {
    useAuth.mockReturnValue({
      isAuthenticated: false,
      isAdmin: false,
      user: null,
      loginSession: vi.fn(),
      logout: vi.fn(),
    });
  });

  it('renders editorial hero copy, interactive seat preview, and auth navigation links', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', { name: /every seat verified/i })
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole('link', { name: /create patron account|create free account/i }).length
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByRole('link', { name: /sign in/i }).length
    ).toBeGreaterThanOrEqual(1);

    // Interactive preview starts with A4 & A5 selected (2 selected)
    expect(screen.getByText('2 selected')).toBeInTheDocument();

    // Tapping an open seat A1 increases selection to 3
    fireEvent.click(screen.getByRole('button', { name: 'A1' }));
    expect(screen.getByText('3 selected')).toBeInTheDocument();
  });
});
