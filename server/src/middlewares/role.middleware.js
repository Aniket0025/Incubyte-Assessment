const AppError = require('../utils/AppError');

/**
 * Restrict route access to users possessing one of the allowed roles.
 * @param {...string} allowedRoles
 * @returns {Function}
 */
const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return next(new AppError('Forbidden: insufficient permissions for this action.', 403));
  }
  return next();
};

module.exports = authorizeRoles;
