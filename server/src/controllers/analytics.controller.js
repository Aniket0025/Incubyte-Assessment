const asyncHandler = require('../utils/asyncHandler');
const AnalyticsRepository = require('../repositories/analytics.repository');
const AnalyticsService = require('../services/analytics.service');

const analyticsService = new AnalyticsService(new AnalyticsRepository());

const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const data = await analyticsService.getDashboardAnalytics();
  res.status(200).json({ success: true, data });
});

module.exports = { getDashboardAnalytics };
