const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const authorizeRoles = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { validateVerifyTicketBody } = require('../validators/ticket.validator');
const ticketController = require('../controllers/ticket.controller');

const router = express.Router();

router.use(authenticate);

router.post(
  '/verify',
  authorizeRoles('admin'),
  validate(validateVerifyTicketBody),
  ticketController.verifyTicket
);

module.exports = router;
