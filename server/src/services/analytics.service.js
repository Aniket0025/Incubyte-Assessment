/**
 * Business service aggregating operational and financial analytics for Admin Studio.
 */
class AnalyticsService {
  /**
   * @param {import('../repositories/analytics.repository')} analyticsRepository
   */
  constructor(analyticsRepository) {
    this.analyticsRepository = analyticsRepository;
  }

  computePercent(part, total) {
    if (!total || total <= 0) return 0;
    return Math.round((part / total) * 1000) / 10;
  }

  /**
   * Compute full Admin dashboard analytics snapshot.
   */
  async getDashboardAnalytics() {
    const [
      bookingTotals,
      inventoryTotals,
      operationalCounts,
      revenueByCategory,
      rawTopEvents,
      bookingTrend,
      recentBookings,
      paymentSummary,
      attentionEvents,
    ] = await Promise.all([
      this.analyticsRepository.getBookingTotals(),
      this.analyticsRepository.getEventInventoryTotals(),
      this.analyticsRepository.getOperationalCounts(),
      this.analyticsRepository.getCategoryBreakdown(),
      this.analyticsRepository.getTopEvents(5),
      this.analyticsRepository.getDailyBookingTrend(14),
      this.analyticsRepository.getRecentBookings(8),
      this.analyticsRepository.getPaymentBreakdown(),
      this.analyticsRepository.getAttentionEvents(6),
    ]);

    const totalBookingsCount =
      bookingTotals.confirmedBookings + bookingTotals.cancelledBookings;
    const totalCapacity = bookingTotals.ticketsSold + inventoryTotals.seatsAvailable;

    const topEvents = rawTopEvents.map((item) => ({
      ...item,
      occupancyRate: this.computePercent(
        item.ticketsSold,
        item.ticketsSold + (item.seatsAvailable || 0)
      ),
    }));

    return {
      overview: {
        totalRevenue: bookingTotals.totalRevenue,
        confirmedBookings: bookingTotals.confirmedBookings,
        cancelledBookings: bookingTotals.cancelledBookings,
        cancellationRate: this.computePercent(
          bookingTotals.cancelledBookings,
          totalBookingsCount
        ),
        ticketsSold: bookingTotals.ticketsSold,
        seatsAvailable: inventoryTotals.seatsAvailable,
        occupancyRate: this.computePercent(bookingTotals.ticketsSold, totalCapacity),
        totalEvents: inventoryTotals.totalEvents,
        upcomingEvents: inventoryTotals.upcomingEvents,
        soldOutEvents: inventoryTotals.soldOutEvents,
        totalPatrons: operationalCounts.totalPatrons,
        activeWaitlistRequests: operationalCounts.activeWaitlistRequests,
        ticketsCheckedIn: operationalCounts.ticketsCheckedIn,
        validTicketsPendingEntry: operationalCounts.validTicketsPendingEntry,
        averageEventRating: inventoryTotals.avgRating,
        refundedAmount: paymentSummary?.refundedAmount || 0,
        failedPaymentsCount: paymentSummary?.failedPaymentsCount || 0,
      },
      revenueByCategory,
      paymentBreakdown: paymentSummary?.byMethod || [],
      topEvents,
      attentionEvents,
      bookingTrend,
      recentBookings,
    };
  }
}

module.exports = AnalyticsService;
