const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyToken } = require('../utils/token.util');
const UserRepository = require('../repositories/user.repository');

const userRepository = new UserRepository();

/**
 * Verify JWT Bearer token and attach authenticated user context to req.user.
 */
const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('Authentication required. Please provide a Bearer token.', 401);
  }

  const token = authHeader.split(' ')[1];
  const decoded = verifyToken(token);

  const user = await userRepository.findById(decoded.userId);
  if (!user) {
    throw new AppError('User belonging to this token no longer exists.', 401);
  }

  req.user = {
    userId: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };

  next();
});

module.exports = authenticate;
