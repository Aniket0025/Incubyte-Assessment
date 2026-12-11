const AnalyticsService = require('../../src/services/analytics.service');

describe('AnalyticsService (Unit)', () => {
  let mockAnalyticsRepo;
  let analyticsService;

  beforeEach(() => {
    mockAnalyticsRepo = {
      getBookingTotals: jest.fn(),
      getEventInventoryTotals: jest.fn(),
      getCategoryBreakdown: jest.fn(),
      getTopEvents: jest.fn(),
      getDailyBookingTrend: jest.fn(),
      getRecentBookings: jest.fn(),
      getOperationalCounts: jest.fn(),
      getPaymentBreakdown: jest.fn(),
      getAttentionEvents: jest.fn(),
    };
    analyticsService = new AnalyticsService(mockAnalyticsRepo);
  });

  it('aggregates KPIs, occupancyRate, cancellationRate, and breakdown cleanly', async () => {
    mockAnalyticsRepo.getBookingTotals.mockResolvedValue({
      totalRevenue: 2400,
      confirmedBookings: 8,
      cancelledBookings: 2,
      ticketsSold: 30,
    });
    mockAnalyticsRepo.getEventInventoryTotals.mockResolvedValue({
      totalEvents: 5,
      upcomingEvents: 4,
      soldOutEvents: 1,
      seatsAvailable: 70,
      avgRating: 4.6,
    });
    mockAnalyticsRepo.getOperationalCounts.mockResolvedValue({
      totalPatrons: 18,
      activeWaitlistRequests: 4,
      ticketsCheckedIn: 12,
      validTicketsPendingEntry: 18,
    });
    mockAnalyticsRepo.getCategoryBreakdown.mockResolvedValue([
      { category: 'concert', revenue: 1600, ticketsSold: 20, bookingsCount: 5 },
      { category: 'theatre', revenue: 800, ticketsSold: 10, bookingsCount: 3 },
    ]);
    mockAnalyticsRepo.getTopEvents.mockResolvedValue([
      {
        eventId: 'evt-1',
        eventCode: 'CON-01',
        name: 'Symphony',
        category: 'concert',
        revenue: 1600,
        ticketsSold: 20,
        seatsAvailable: 5,
        averageRating: 4.8,
        reviewCount: 4,
      },
    ]);
    mockAnalyticsRepo.getDailyBookingTrend.mockResolvedValue([
      { date: '2026-12-10', bookings: 3, tickets: 8, revenue: 640 },
    ]);
    mockAnalyticsRepo.getRecentBookings.mockResolvedValue([
      { _id: 'bkg-1', totalPrice: 240, status: 'confirmed' },
    ]);
    mockAnalyticsRepo.getPaymentBreakdown.mockResolvedValue({
      refundedAmount: 150,
      failedPaymentsCount: 2,
      byMethod: [
        { method: 'card', amount: 1800, count: 6 },
        { method: 'upi', amount: 600, count: 2 },
      ],
    });
    mockAnalyticsRepo.getAttentionEvents.mockResolvedValue([
      { eventId: 'evt-2', eventCode: 'THE-02', name: 'Sold Out Show', seatsAvailable: 0, waitlistCount: 3 },
    ]);

    const result = await analyticsService.getDashboardAnalytics();

    expect(result.overview).toMatchObject({
      totalRevenue: 2400,
      confirmedBookings: 8,
      cancelledBookings: 2,
      cancellationRate: 20,
      ticketsSold: 30,
      seatsAvailable: 70,
      occupancyRate: 30,
      totalEvents: 5,
      upcomingEvents: 4,
      soldOutEvents: 1,
      totalPatrons: 18,
      activeWaitlistRequests: 4,
      ticketsCheckedIn: 12,
      validTicketsPendingEntry: 18,
      averageEventRating: 4.6,
      refundedAmount: 150,
      failedPaymentsCount: 2,
    });
    expect(result.revenueByCategory).toHaveLength(2);
    expect(result.topEvents[0].occupancyRate).toBe(80);
    expect(result.bookingTrend).toHaveLength(1);
    expect(result.recentBookings).toHaveLength(1);
    expect(result.paymentBreakdown).toHaveLength(2);
    expect(result.attentionEvents).toHaveLength(1);
  });

  it('handles zero bookings and zero seats safely without NaN', async () => {
    mockAnalyticsRepo.getBookingTotals.mockResolvedValue({
      totalRevenue: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      ticketsSold: 0,
    });
    mockAnalyticsRepo.getEventInventoryTotals.mockResolvedValue({
      totalEvents: 0,
      upcomingEvents: 0,
      soldOutEvents: 0,
      seatsAvailable: 0,
      avgRating: 0,
    });
    mockAnalyticsRepo.getOperationalCounts.mockResolvedValue({
      totalPatrons: 0,
      activeWaitlistRequests: 0,
      ticketsCheckedIn: 0,
      validTicketsPendingEntry: 0,
    });
    mockAnalyticsRepo.getCategoryBreakdown.mockResolvedValue([]);
    mockAnalyticsRepo.getTopEvents.mockResolvedValue([]);
    mockAnalyticsRepo.getDailyBookingTrend.mockResolvedValue([]);
    mockAnalyticsRepo.getRecentBookings.mockResolvedValue([]);
    mockAnalyticsRepo.getPaymentBreakdown.mockResolvedValue({
      refundedAmount: 0,
      failedPaymentsCount: 0,
      byMethod: [],
    });
    mockAnalyticsRepo.getAttentionEvents.mockResolvedValue([]);

    const result = await analyticsService.getDashboardAnalytics();

    expect(result.overview.occupancyRate).toBe(0);
    expect(result.overview.cancellationRate).toBe(0);
    expect(result.paymentBreakdown).toEqual([]);
    expect(result.attentionEvents).toEqual([]);
  });
});
