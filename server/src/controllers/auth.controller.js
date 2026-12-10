const asyncHandler = require('../utils/asyncHandler');
const UserRepository = require('../repositories/user.repository');
const AuthService = require('../services/auth.service');

const authService = new AuthService(new UserRepository());

const register = asyncHandler(async (req, res) => {
  const result = await authService.register(req.body);
  res.status(201).json({
    success: true,
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = { register, login };
