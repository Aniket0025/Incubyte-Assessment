import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AdminAnalyticsSection from '../components/admin/AdminAnalyticsSection';

describe('AdminAnalyticsSection', () => {
  const sampleAnalytics = {
    overview: {
      totalRevenue: 2450,
      confirmedBookings: 12,
      cancelledBookings: 3,
      cancellationRate: 20,
      ticketsSold: 28,
      seatsAvailable: 72,
      occupancyRate: 28,
      totalEvents: 5,
      upcomingEvents: 4,
      soldOutEvents: 1,
      totalPatrons: 15,
      activeWaitlistRequests: 6,
      ticketsCheckedIn: 9,
      validTicketsPendingEntry: 19,
      averageEventRating: 4.7,
      refundedAmount: 170,
      failedPaymentsCount: 2,
    },
    revenueByCategory: [
      { category: 'concert', revenue: 1650, ticketsSold: 18, bookingsCount: 8 },
      { category: 'theatre', revenue: 800, ticketsSold: 10, bookingsCount: 4 },
    ],
    paymentBreakdown: [
      { method: 'card', amount: 1850, count: 9 },
      { method: 'upi', amount: 600, count: 3 },
    ],
    topEvents: [
      {
        eventId: 'evt-1',
        eventCode: 'CON-2026-01',
        name: 'Midnight Brass Ensemble',
        category: 'concert',
        revenue: 1650,
        ticketsSold: 18,
        occupancyRate: 75,
        averageRating: 4.8,
        reviewCount: 5,
      },
    ],
    attentionEvents: [
      {
        eventId: 'evt-2',
        eventCode: 'CON-2026-15',
        name: 'Monsoon Acoustic Sessions',
        seatsAvailable: 0,
        waitlistCount: 4,
        requestedSeats: 7,
      },
    ],
    bookingTrend: [
      { date: '2026-12-10', bookings: 4, tickets: 9, revenue: 850 },
    ],
    recentBookings: [
      {
        _id: 'tx-1',
        patronName: 'Alice Patron',
        eventCode: 'CON-2026-01',
        tickets: 2,
        totalPrice: 170,
        status: 'confirmed',
        paymentMethod: 'card',
        paymentStatus: 'paid',
        bookedAt: new Date().toISOString(),
      },
    ],
  };

  it('renders KPIs, payment method mix, attention alerts, top shows, and triggers actions', () => {
    const onRefresh = vi.fn();
    const onQuickAddSeats = vi.fn();

    render(
      <AdminAnalyticsSection
        analytics={sampleAnalytics}
        loading={false}
        onRefresh={onRefresh}
        onQuickAddSeats={onQuickAddSeats}
      />
    );

    expect(screen.getByText('$2,450')).toBeInTheDocument();
    expect(screen.getByText('28.0%')).toBeInTheDocument();
    expect(screen.getByText('20.0%')).toBeInTheDocument();
    expect(screen.getByText('9')).toBeInTheDocument();
    expect(screen.getByText('4.7')).toBeInTheDocument();
    expect(screen.getByText('$170 refunded', { exact: false })).toBeInTheDocument();
    expect(screen.getByText('Payment Method Mix')).toBeInTheDocument();
    expect(screen.getByText('UPI')).toBeInTheDocument();
    expect(screen.getByText('Monsoon Acoustic Sessions')).toBeInTheDocument();
    expect(screen.getByText('Midnight Brass Ensemble')).toBeInTheDocument();
    expect(screen.getByText('Alice Patron')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /replenish seats/i }));
    expect(onQuickAddSeats).toHaveBeenCalledWith(sampleAnalytics.attentionEvents[0]);

    fireEvent.click(screen.getByRole('button', { name: /refresh/i }));
    expect(onRefresh).toHaveBeenCalled();
  });
});
