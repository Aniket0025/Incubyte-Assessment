const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const waitlistController = require('../controllers/waitlist.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', waitlistController.getMyNotifications);
router.patch('/read-all', waitlistController.markAllNotificationsRead);
router.patch('/:id/read', waitlistController.markNotificationRead);

module.exports = router;
