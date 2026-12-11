const express = require('express');
const authController = require('../controllers/auth.controller');
const validate = require('../middlewares/validate.middleware');
const { validateRegisterBody, validateLoginBody } = require('../validators/auth.validator');

const router = express.Router();

router.post('/register', validate(validateRegisterBody), authController.register);
router.post('/login', validate(validateLoginBody), authController.login);
router.get('/demo-accounts', authController.getDemoAccounts);
router.post('/demo-login', authController.demoLogin);

module.exports = router;
