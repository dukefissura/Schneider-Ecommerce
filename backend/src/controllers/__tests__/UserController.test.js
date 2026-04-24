const UserController = require('../../src/controllers/UserController');
const { User } = require('../../src/models');
const jwt = require('jsonwebtoken');

// Mock do modelo User
jest.mock('../../src/models', () => ({
  User: {
    findOne: jest.fn(),
    create: jest.fn(),
  },
  sequelize: {},
  Order: {},
  OrderItem: {},
  Product: {},
}));

// Mock do EmailService
jest.mock('../../src/services/EmailService', () => ({
  sendWelcomeEmail: jest.fn().mockResolvedValue({ messageId: 'test123' }),
}));

// Mock do jwt
jest.mock('jsonwebtoken');

describe('UserController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'test_secret_key';
  });

  describe('POST /register', () => {
    it('should register a new user successfully', async (done) => {
      const mockUser = {
        id: 1,
        name: 'João Silva',
        email: 'joao@test.com',
        password: 'hashedPassword',
        phone: '11999999999',
        cpf: '123456789',
        role: 'customer',
      };

      User.findOne.mockResolvedValue(null); // Email não existe
      User.create.mockResolvedValue(mockUser);
      jwt.sign.mockReturnValue('valid_jwt_token');

      const req = {
        body: {
          name: 'João Silva',
          email: 'joao@test.com',
          password: 'senha123',
          phone: '11999999999',
          cpf: '123456789',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.register(req, res);

      expect(User.findOne).toHaveBeenCalledWith({
        where: { email: 'joao@test.com' },
      });
      expect(User.create).toHaveBeenCalled();
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'User registered successfully',
          token: 'valid_jwt_token',
          user: expect.objectContaining({
            email: 'joao@test.com',
            role: 'customer',
          }),
        })
      );
      done();
    });

    it('should return 400 if email already exists', async (done) => {
      User.findOne.mockResolvedValue({ id: 1, email: 'joao@test.com' });

      const req = {
        body: {
          name: 'João Silva',
          email: 'joao@test.com',
          password: 'senha123',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.register(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Email already registered',
      });
      done();
    });

    it('should return 500 on database error', async (done) => {
      User.findOne.mockRejectedValue(new Error('DB Error'));

      const req = {
        body: {
          name: 'João Silva',
          email: 'joao@test.com',
          password: 'senha123',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.register(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Server error',
        })
      );
      done();
    });
  });

  describe('POST /login', () => {
    it('should login user successfully', async (done) => {
      const mockUser = {
        id: 1,
        email: 'joao@test.com',
        password: '$2a$10$hashedPassword',
        name: 'João Silva',
        role: 'customer',
        validPassword: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValue(mockUser);
      jwt.sign.mockReturnValue('valid_jwt_token');

      const req = {
        body: {
          email: 'joao@test.com',
          password: 'senha123',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.login(req, res);

      expect(User.findOne).toHaveBeenCalledWith({
        where: { email: 'joao@test.com' },
      });
      expect(mockUser.validPassword).toHaveBeenCalledWith('senha123');
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Login successful',
          token: 'valid_jwt_token',
        })
      );
      done();
    });

    it('should return 401 if user not found', async (done) => {
      User.findOne.mockResolvedValue(null);

      const req = {
        body: {
          email: 'naoexiste@test.com',
          password: 'senha123',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invalid credentials',
      });
      done();
    });

    it('should return 401 if password is wrong', async (done) => {
      const mockUser = {
        id: 1,
        email: 'joao@test.com',
        validPassword: jest.fn().mockResolvedValue(false),
      };

      User.findOne.mockResolvedValue(mockUser);

      const req = {
        body: {
          email: 'joao@test.com',
          password: 'senhaerrada',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Invalid credentials',
      });
      done();
    });
  });
});
