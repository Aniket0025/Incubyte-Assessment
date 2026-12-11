const express = require('express');
const authenticate = require('../middlewares/auth.middleware');
const requireAdmin = require('../middlewares/role.middleware');
const validate = require('../middlewares/validate.middleware');
const { validateCreateCouponBody, validateApplyCouponBody } = require('../validators/coupon.validator');
const couponController = require('../controllers/coupon.controller');

const router = express.Router();

router.use(authenticate);

router.get('/active', couponController.listActiveCoupons);
router.post('/validate', validate(validateApplyCouponBody), couponController.validateCoupon);

router.get('/', requireAdmin, couponController.listCoupons);
router.post('/', requireAdmin, validate(validateCreateCouponBody), couponController.createCoupon);
router.patch('/:id/status', requireAdmin, couponController.toggleCouponStatus);
router.delete('/:id', requireAdmin, couponController.deleteCoupon);

module.exports = router;
