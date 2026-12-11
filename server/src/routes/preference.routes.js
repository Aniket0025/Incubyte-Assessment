const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const preferenceController = require('../controllers/preference.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', preferenceController.getPreferences);
router.post('/:type/:eventId', preferenceController.addEventToList);
router.delete('/:type/:eventId', preferenceController.removeEventFromList);

module.exports = router;
