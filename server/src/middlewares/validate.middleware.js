/**
 * Express middleware factory wrapping validator functions.
 * @param {(body: object, req: object) => void} validatorFn
 * @returns {Function}
 */
const validate = (validatorFn) => (req, res, next) => {
  try {
    validatorFn(req.body, req);
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = validate;
