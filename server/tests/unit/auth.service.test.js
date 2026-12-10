const bcrypt = require('bcryptjs');
const AuthService = require('../../src/services/auth.service');
const AppError = require('../../src/utils/AppError');

describe('AuthService (Unit)', () => {
  let mockUserRepo;
  let authService;

  beforeEach(() => {
    mockUserRepo = {
      findByEmail: jest.fn(),
      create: jest.fn(),
      findById: jest.fn(),
    };
    authService = new AuthService(mockUserRepo);
  });

  describe('register', () => {
    it('hashes password, creates a user with default role "user", and returns token + sanitized user', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);
      mockUserRepo.create.mockImplementation(async (data) => ({
        _id: 'user-123',
        ...data,
      }));

      const result = await authService.register({
        name: 'Alice',
        email: 'Alice@Example.com',
        password: 'Password123!',
      });

      expect(mockUserRepo.findByEmail).toHaveBeenCalledWith('alice@example.com');
      const createdPayload = mockUserRepo.create.mock.calls[0][0];
      expect(createdPayload.email).toBe('alice@example.com');
      expect(createdPayload.role).toBe('user');
      expect(createdPayload.password).not.toBe('Password123!');
      expect(await bcrypt.compare('Password123!', createdPayload.password)).toBe(true);

      expect(result.token).toEqual(expect.any(String));
      expect(result.user).toEqual({
        id: 'user-123',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
      });
      expect(result.user.password).toBeUndefined();
    });

    it('throws 409 AppError when email is already registered', async () => {
      mockUserRepo.findByEmail.mockResolvedValue({ _id: 'existing-1', email: 'alice@example.com' });

      await expect(
        authService.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'Password123!',
        })
      ).rejects.toMatchObject({
        statusCode: 409,
        message: 'Email is already registered',
      });
      expect(mockUserRepo.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('returns JWT token and sanitized user when credentials are valid', async () => {
      const hashedPassword = await bcrypt.hash('Secret123!', 10);
      mockUserRepo.findByEmail.mockResolvedValue({
        _id: 'user-456',
        name: 'Bob',
        email: 'bob@example.com',
        password: hashedPassword,
        role: 'admin',
      });

      const result = await authService.login({
        email: 'BOB@Example.com',
        password: 'Secret123!',
      });

      expect(mockUserRepo.findByEmail).toHaveBeenCalledWith('bob@example.com');
      expect(result.token).toEqual(expect.any(String));
      expect(result.user).toEqual({
        id: 'user-456',
        name: 'Bob',
        email: 'bob@example.com',
        role: 'admin',
      });
    });

    it('throws 401 AppError when user does not exist', async () => {
      mockUserRepo.findByEmail.mockResolvedValue(null);

      await expect(
        authService.login({
          email: 'unknown@example.com',
          password: 'Secret123!',
        })
      ).rejects.toBeInstanceOf(AppError);

      await expect(
        authService.login({
          email: 'unknown@example.com',
          password: 'Secret123!',
        })
      ).rejects.toMatchObject({ statusCode: 401 });
    });

    it('throws 401 AppError when password is incorrect', async () => {
      const hashedPassword = await bcrypt.hash('CorrectPass1!', 10);
      mockUserRepo.findByEmail.mockResolvedValue({
        _id: 'user-456',
        name: 'Bob',
        email: 'bob@example.com',
        password: hashedPassword,
        role: 'user',
      });

      await expect(
        authService.login({
          email: 'bob@example.com',
          password: 'WrongPassword!',
        })
      ).rejects.toMatchObject({
        statusCode: 401,
        message: 'Invalid email or password',
      });
    });
  });
});
