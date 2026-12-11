const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const waitlistController = require('../controllers/waitlist.controller');

const router = express.Router();

router.use(authenticate);

router.get('/me', waitlistController.getMyWaitlist);

module.exports = router;
