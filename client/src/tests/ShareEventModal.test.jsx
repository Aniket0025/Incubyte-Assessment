import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ShareEventModal from '../components/events/ShareEventModal';
import { buildEventShareUrl, buildSocialShareLinks } from '../utils/share';

describe('social sharing utilities & ShareEventModal', () => {
  const sampleEvent = {
    _id: 'evt-99',
    eventCode: 'CON-2026-99',
    name: 'Midnight Brass Ensemble',
    venue: 'Royal Opera Conservatory',
    category: 'concert',
    dateTime: new Date(2026, 11, 25, 19, 30).toISOString(),
    ticketPrice: 85,
    seatsAvailable: 24,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('builds deep-link URLs and social channel links accurately', () => {
    const url = buildEventShareUrl(sampleEvent, 'https://marquee.example');
    expect(url).toBe('https://marquee.example/?event=evt-99');

    const links = buildSocialShareLinks(sampleEvent, 'https://marquee.example');
    expect(links.whatsapp).toContain('https://wa.me/?text=');
    expect(links.x).toContain('https://twitter.com/intent/tweet');
    expect(links.linkedin).toContain('https://www.linkedin.com/sharing/share-offsite/');
    expect(links.telegram).toContain('https://t.me/share/url');
    expect(links.email).toContain('mailto:?subject=');
  });

  it('renders ShareEventModal with copyable URL, social channel links, and copy button state', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    render(<ShareEventModal event={sampleEvent} isOpen onClose={vi.fn()} />);

    expect(screen.getByText('Share Event')).toBeInTheDocument();
    expect(screen.getAllByText('Midnight Brass Ensemble').length).toBeGreaterThanOrEqual(1);

    const urlInput = screen.getByLabelText(/direct event link/i);
    expect(urlInput.value).toContain('/?event=evt-99');

    expect(screen.getByRole('link', { name: /whatsapp/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://wa.me/?text=')
    );
    expect(screen.getByRole('link', { name: /x \/ twitter/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://twitter.com/intent/tweet')
    );
    expect(screen.getByRole('link', { name: /linkedin/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://www.linkedin.com/sharing/share-offsite/')
    );
    expect(screen.getByRole('link', { name: /telegram/i })).toHaveAttribute(
      'href',
      expect.stringContaining('https://t.me/share/url')
    );

    fireEvent.click(screen.getByRole('button', { name: /copy link/i }));
    expect(writeText).toHaveBeenCalledWith(urlInput.value);
    expect(await screen.findByText('Copied')).toBeInTheDocument();
  });
});
