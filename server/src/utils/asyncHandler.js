/**
 * Wraps an async Express controller to forward rejected promises to Express error middleware.
 * @param {Function} fn - Async Express route handler.
 * @returns {Function}
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
