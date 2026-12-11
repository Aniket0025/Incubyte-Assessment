const Booking = require('../models/Booking');
const Event = require('../models/Event');
const User = require('../models/User');
const Ticket = require('../models/Ticket');
const WaitlistEntry = require('../models/WaitlistEntry');
const Payment = require('../models/Payment');
const Coupon = require('../models/Coupon');

/**
 * Aggregation and metrics queries for the Admin Analytics dashboard.
 */
class AnalyticsRepository {
  async getBookingTotals() {
    const rows = await Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          revenue: { $sum: '$totalPrice' },
          grossRevenue: { $sum: { $ifNull: ['$subtotalPrice', '$totalPrice'] } },
          discounts: { $sum: { $ifNull: ['$discountAmount', 0] } },
          tickets: { $sum: '$tickets' },
        },
      },
    ]);

    const confirmed = rows.find((r) => r._id === 'confirmed') || {
      count: 0,
      revenue: 0,
      grossRevenue: 0,
      discounts: 0,
      tickets: 0,
    };
    const cancelled = rows.find((r) => r._id === 'cancelled') || { count: 0 };

    return {
      totalRevenue: Math.round(confirmed.revenue * 100) / 100,
      grossRevenue: Math.round((confirmed.grossRevenue || confirmed.revenue) * 100) / 100,
      totalDiscounts: Math.round((confirmed.discounts || 0) * 100) / 100,
      confirmedBookings: confirmed.count,
      cancelledBookings: cancelled.count,
      ticketsSold: confirmed.tickets,
    };
  }

  async getEventInventoryTotals() {
    const now = new Date();
    const [totalEvents, upcomingEvents, soldOutEvents, seatAndRatingRows] = await Promise.all([
      Event.countDocuments(),
      Event.countDocuments({ dateTime: { $gt: now } }),
      Event.countDocuments({ dateTime: { $gt: now }, seatsAvailable: 0 }),
      Event.aggregate([
        {
          $group: {
            _id: null,
            seatsAvailable: { $sum: '$seatsAvailable' },
            ratedSum: {
              $sum: {
                $cond: [{ $gt: ['$reviewCount', 0] }, '$averageRating', 0],
              },
            },
            ratedCount: {
              $sum: {
                $cond: [{ $gt: ['$reviewCount', 0] }, 1, 0],
              },
            },
          },
        },
      ]),
    ]);

    const agg = seatAndRatingRows[0] || { seatsAvailable: 0, ratedSum: 0, ratedCount: 0 };
    const avgRating =
      agg.ratedCount > 0 ? Math.round((agg.ratedSum / agg.ratedCount) * 10) / 10 : 0;

    return {
      totalEvents,
      upcomingEvents,
      soldOutEvents,
      seatsAvailable: agg.seatsAvailable,
      avgRating,
    };
  }

  async getOperationalCounts() {
    const [totalPatrons, activeWaitlistRequests, ticketsCheckedIn, validTicketsPendingEntry] =
      await Promise.all([
        User.countDocuments({ role: 'user' }),
        WaitlistEntry.countDocuments({ status: { $in: ['waiting', 'notified'] } }),
        Ticket.countDocuments({ status: 'checked_in' }),
        Ticket.countDocuments({ status: 'valid' }),
      ]);

    return {
      totalPatrons,
      activeWaitlistRequests,
      ticketsCheckedIn,
      validTicketsPendingEntry,
    };
  }

  async getCategoryBreakdown() {
    return Booking.aggregate([
      { $match: { status: 'confirmed' } },
      {
        $lookup: {
          from: 'events',
          localField: 'event',
          foreignField: '_id',
          as: 'eventDoc',
        },
      },
      { $unwind: '$eventDoc' },
      {
        $group: {
          _id: '$eventDoc.category',
          revenue: { $sum: '$totalPrice' },
          ticketsSold: { $sum: '$tickets' },
          bookingsCount: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          revenue: { $round: ['$revenue', 2] },
          ticketsSold: 1,
          bookingsCount: 1,
        },
      },
      { $sort: { revenue: -1 } },
    ]);
  }

  async getTopEvents(limit = 5) {
    return Booking.aggregate([
      { $match: { status: 'confirmed' } },
      {
        $group: {
          _id: '$event',
          revenue: { $sum: '$totalPrice' },
          ticketsSold: { $sum: '$tickets' },
        },
      },
      {
        $lookup: {
          from: 'events',
          localField: '_id',
          foreignField: '_id',
          as: 'eventDoc',
        },
      },
      { $unwind: '$eventDoc' },
      {
        $project: {
          _id: 0,
          eventId: { $toString: '$_id' },
          eventCode: '$eventDoc.eventCode',
          name: '$eventDoc.name',
          category: '$eventDoc.category',
          seatsAvailable: '$eventDoc.seatsAvailable',
          bannerImage: '$eventDoc.bannerImage',
          averageRating: '$eventDoc.averageRating',
          reviewCount: '$eventDoc.reviewCount',
          revenue: { $round: ['$revenue', 2] },
          ticketsSold: 1,
        },
      },
      { $sort: { revenue: -1, ticketsSold: -1 } },
      { $limit: limit },
    ]);
  }

  async getDailyBookingTrend(days = 14) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - (days - 1));
    startDate.setHours(0, 0, 0, 0);

    return Booking.aggregate([
      {
        $match: {
          status: 'confirmed',
          bookedAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$bookedAt' } },
          bookings: { $sum: 1 },
          tickets: { $sum: '$tickets' },
          revenue: { $sum: '$totalPrice' },
        },
      },
      {
        $project: {
          _id: 0,
          date: '$_id',
          bookings: 1,
          tickets: 1,
          revenue: { $round: ['$revenue', 2] },
        },
      },
      { $sort: { date: 1 } },
    ]);
  }

  async getRecentBookings(limit = 6) {
    const docs = await Booking.find()
      .populate('user', 'name email')
      .populate('event', 'eventCode name')
      .sort({ bookedAt: -1 })
      .limit(limit);

    return docs.map((doc) => ({
      _id: doc._id.toString(),
      patronName: doc.user?.name || 'Patron',
      patronEmail: doc.user?.email || '',
      eventCode: doc.event?.eventCode || 'N/A',
      eventName: doc.event?.name || 'Removed event',
      tickets: doc.tickets,
      totalPrice: doc.totalPrice,
      couponCode: doc.couponCode || null,
      discountAmount: doc.discountAmount || 0,
      status: doc.status,
      paymentMethod: doc.payment?.method || null,
      paymentStatus: doc.payment?.paymentStatus || null,
      transactionId: doc.payment?.transactionId || null,
      bookedAt: doc.bookedAt,
    }));
  }

  async getPaymentBreakdown() {
    const [statusRows, methodRows] = await Promise.all([
      Payment.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
      ]),
      Payment.aggregate([
        { $match: { status: 'succeeded' } },
        {
          $group: {
            _id: '$method',
            count: { $sum: 1 },
            amount: { $sum: '$amount' },
          },
        },
        {
          $project: {
            _id: 0,
            method: '$_id',
            count: 1,
            amount: { $round: ['$amount', 2] },
          },
        },
        { $sort: { amount: -1 } },
      ]),
    ]);

    const refunded = statusRows.find((r) => r._id === 'refunded') || { amount: 0 };
    const failed = statusRows.find((r) => r._id === 'failed') || { count: 0 };

    return {
      refundedAmount: Math.round(refunded.amount * 100) / 100,
      failedPaymentsCount: failed.count,
      byMethod: methodRows,
    };
  }

  async getAttentionEvents(limit = 6) {
    const now = new Date();
    const lowSeatEvents = await Event.find({
      dateTime: { $gt: now },
      seatsAvailable: { $lte: 10 },
    })
      .sort({ seatsAvailable: 1, dateTime: 1 })
      .limit(limit);

    if (lowSeatEvents.length === 0) return [];

    const eventIds = lowSeatEvents.map((e) => e._id);
    const waitlistRows = await WaitlistEntry.aggregate([
      {
        $match: {
          event: { $in: eventIds },
          status: { $in: ['waiting', 'notified'] },
        },
      },
      {
        $group: {
          _id: '$event',
          waitlistCount: { $sum: 1 },
          requestedSeats: { $sum: '$ticketsRequested' },
        },
      },
    ]);

    const waitlistMap = new Map(
      waitlistRows.map((row) => [row._id.toString(), row])
    );

    return lowSeatEvents
      .map((evt) => {
        const wl = waitlistMap.get(evt._id.toString()) || {
          waitlistCount: 0,
          requestedSeats: 0,
        };
        return {
          eventId: evt._id.toString(),
          eventCode: evt.eventCode,
          name: evt.name,
          category: evt.category,
          dateTime: evt.dateTime,
          seatsAvailable: evt.seatsAvailable,
          waitlistCount: wl.waitlistCount,
          requestedSeats: wl.requestedSeats,
        };
      })
      .sort((a, b) => b.waitlistCount - a.waitlistCount || a.seatsAvailable - b.seatsAvailable);
  }

  async getCouponImpact(limit = 5) {
    const [activeCoupons, totalCoupons, topCoupons] = await Promise.all([
      Coupon.countDocuments({ isActive: true }),
      Coupon.countDocuments(),
      Booking.aggregate([
        { $match: { status: 'confirmed', couponCode: { $ne: null } } },
        {
          $group: {
            _id: '$couponCode',
            redemptions: { $sum: 1 },
            discountGranted: { $sum: { $ifNull: ['$discountAmount', 0] } },
            netRevenue: { $sum: '$totalPrice' },
          },
        },
        {
          $project: {
            _id: 0,
            code: '$_id',
            redemptions: 1,
            discountGranted: { $round: ['$discountGranted', 2] },
            netRevenue: { $round: ['$netRevenue', 2] },
          },
        },
        { $sort: { redemptions: -1, netRevenue: -1 } },
        { $limit: limit },
      ]),
    ]);

    return {
      activeCoupons,
      totalCoupons,
      topCoupons,
    };
  }

  async getVenueBreakdown(limit = 5) {
    return Booking.aggregate([
      { $match: { status: 'confirmed' } },
      {
        $lookup: {
          from: 'events',
          localField: 'event',
          foreignField: '_id',
          as: 'eventDoc',
        },
      },
      { $unwind: '$eventDoc' },
      {
        $group: {
          _id: '$eventDoc.venue',
          revenue: { $sum: '$totalPrice' },
          ticketsSold: { $sum: '$tickets' },
          eventIds: { $addToSet: '$eventDoc._id' },
        },
      },
      {
        $project: {
          _id: 0,
          venue: '$_id',
          revenue: { $round: ['$revenue', 2] },
          ticketsSold: 1,
          eventsCount: { $size: '$eventIds' },
        },
      },
      { $sort: { revenue: -1 } },
      { $limit: limit },
    ]);
  }

  async getUpcomingScheduleHealth(limit = 6) {
    const now = new Date();
    const upcoming = await Event.find({ dateTime: { $gt: now } })
      .sort({ dateTime: 1 })
      .limit(limit);

    if (upcoming.length === 0) return [];

    const eventIds = upcoming.map((e) => e._id);
    const salesRows = await Booking.aggregate([
      { $match: { event: { $in: eventIds }, status: 'confirmed' } },
      {
        $group: {
          _id: '$event',
          ticketsSold: { $sum: '$tickets' },
          revenue: { $sum: '$totalPrice' },
        },
      },
    ]);
    const salesMap = new Map(salesRows.map((r) => [r._id.toString(), r]));

    return upcoming.map((evt) => {
      const sales = salesMap.get(evt._id.toString()) || { ticketsSold: 0, revenue: 0 };
      const totalCapacity = sales.ticketsSold + (evt.seatsAvailable || 0);
      const occupancyRate =
        totalCapacity > 0 ? Math.round((sales.ticketsSold / totalCapacity) * 1000) / 10 : 0;

      return {
        eventId: evt._id.toString(),
        eventCode: evt.eventCode,
        name: evt.name,
        venue: evt.venue,
        category: evt.category,
        dateTime: evt.dateTime,
        bannerImage: evt.bannerImage || '',
        seatsAvailable: evt.seatsAvailable,
        ticketsSold: sales.ticketsSold,
        revenue: Math.round(sales.revenue * 100) / 100,
        occupancyRate,
      };
    });
  }
}

module.exports = AnalyticsRepository;
