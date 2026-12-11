const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const analyticsController = require('../controllers/analytics.controller');

const router = express.Router();

router.use(authenticate, authorizeRoles('admin'));

router.get('/analytics', analyticsController.getDashboardAnalytics);

module.exports = router;
