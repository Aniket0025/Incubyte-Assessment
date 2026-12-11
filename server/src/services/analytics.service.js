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
    const repo = this.analyticsRepository;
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
      couponImpact,
      venueBreakdown,
      upcomingSchedule,
    ] = await Promise.all([
      repo.getBookingTotals(),
      repo.getEventInventoryTotals(),
      repo.getOperationalCounts(),
      repo.getCategoryBreakdown(),
      repo.getTopEvents(5),
      repo.getDailyBookingTrend(14),
      repo.getRecentBookings(8),
      repo.getPaymentBreakdown(),
      repo.getAttentionEvents(6),
      typeof repo.getCouponImpact === 'function'
        ? repo.getCouponImpact(5)
        : { activeCoupons: 0, totalCoupons: 0, topCoupons: [] },
      typeof repo.getVenueBreakdown === 'function' ? repo.getVenueBreakdown(5) : [],
      typeof repo.getUpcomingScheduleHealth === 'function' ? repo.getUpcomingScheduleHealth(6) : [],
    ]);

    const totalBookingsCount =
      bookingTotals.confirmedBookings + bookingTotals.cancelledBookings;
    const totalCapacity = bookingTotals.ticketsSold + inventoryTotals.seatsAvailable;
    const totalPassesIssued =
      operationalCounts.ticketsCheckedIn + operationalCounts.validTicketsPendingEntry;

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
        grossRevenue: bookingTotals.grossRevenue ?? bookingTotals.totalRevenue,
        totalDiscounts: bookingTotals.totalDiscounts ?? 0,
        averageOrderValue:
          bookingTotals.confirmedBookings > 0
            ? Math.round((bookingTotals.totalRevenue / bookingTotals.confirmedBookings) * 100) / 100
            : 0,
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
        checkInRate: this.computePercent(operationalCounts.ticketsCheckedIn, totalPassesIssued),
        averageEventRating: inventoryTotals.avgRating,
        refundedAmount: paymentSummary?.refundedAmount || 0,
        failedPaymentsCount: paymentSummary?.failedPaymentsCount || 0,
        activeCoupons: couponImpact?.activeCoupons || 0,
        totalCoupons: couponImpact?.totalCoupons || 0,
      },
      revenueByCategory,
      paymentBreakdown: paymentSummary?.byMethod || [],
      topEvents,
      attentionEvents,
      bookingTrend,
      recentBookings,
      topCoupons: couponImpact?.topCoupons || [],
      venueBreakdown,
      upcomingSchedule,
    };
  }
}

module.exports = AnalyticsService;
