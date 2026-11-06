const UserController = require('../UserController');
const { User } = require('../../models');
const jwt = require('jsonwebtoken');
const EmailService = require('../../services/EmailService');

// Mock do modelo User
jest.mock('../../models', () => ({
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
jest.mock('../../services/EmailService', () => ({
  sendEmailVerification: jest.fn().mockResolvedValue({ messageId: 'test123' }),
}));

// Mock do jwt
jest.mock('jsonwebtoken');

describe('UserController', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.JWT_SECRET = 'test_secret_key';
    // resetMocks:true zera implementacoes — restaura EmailService aqui
    EmailService.sendEmailVerification.mockResolvedValue({ messageId: 'test123' });
  });

  describe('POST /register', () => {
    it('should register a new user successfully', async () => {
      const mockUser = {
        id: 1,
        name: 'João Silva',
        email: 'joao@test.com',
        password: 'hashedPassword',
        phone: '11999999999',
        cpf: '12345678901',
        role: 'customer',
      };

      User.findOne.mockResolvedValue(null); // Email não existe
      User.create.mockResolvedValue(mockUser);
      const req = {
        body: {
          name: 'João Silva',
          email: 'joao@test.com',
          password: 'Senha@12345',
          phone: '11999999999',
          cpf: '12345678901',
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
          message: 'Conta criada! Verifique seu e-mail para ativar a conta.',
          emailSent: true,
          user: expect.objectContaining({
            email: 'joao@test.com',
            emailVerified: false,
          }),
        })
      );
    });

    it('should return 400 if email already exists', async () => {
      User.findOne.mockResolvedValue({ id: 1, email: 'joao@test.com' });

      const req = {
        body: {
          name: 'João Silva',
          email: 'joao@test.com',
          password: 'Senha@12345',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.register(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Já existe uma conta com este e-mail.',
        code: 'EMAIL_EM_USO',
      });
    });

    it('should return 500 on database error', async () => {
      User.findOne.mockRejectedValue(new Error('DB Error'));

      const req = {
        body: {
          name: 'João Silva',
          email: 'joao@test.com',
          password: 'Senha@12345',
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
          message: 'Erro no servidor. Tente de novo em instantes.',
        })
      );
    });

    it('should return emailSent false when verification email fails', async () => {
      const mockUser = {
        id: 2,
        name: 'Maria Silva',
        email: 'maria@test.com',
        password: 'hashedPassword',
        role: 'customer',
      };

      User.findOne.mockResolvedValue(null);
      User.create.mockResolvedValue(mockUser);
      EmailService.sendEmailVerification.mockRejectedValueOnce(new Error('Email service unavailable'));

      const req = {
        body: {
          name: 'Maria Silva',
          email: 'maria@test.com',
          password: 'Senha@12345',
        },
      };

      const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn(),
      };

      await UserController.register(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          emailSent: false,
        })
      );
    });
  });

  describe('POST /login', () => {
    it('should login user successfully', async () => {
      const mockUser = {
        id: 1,
        email: 'joao@test.com',
        password: '$2a$10$hashedPassword',
        name: 'João Silva',
        role: 'customer',
        emailVerified: true,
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
          message: 'Login realizado.',
          token: 'valid_jwt_token',
        })
      );
    });

    it('should return 401 if user not found', async () => {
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
        message: 'E-mail ou senha incorretos.',
      });
    });

    it('should return 401 if password is wrong', async () => {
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
        message: 'E-mail ou senha incorretos.',
      });
    });

    it('should return 403 if email is not verified', async () => {
      const mockUser = {
        id: 1,
        email: 'joao@test.com',
        emailVerified: false,
        validPassword: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValue(mockUser);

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

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Confirme seu e-mail antes de entrar: enviamos um link quando você criou a conta.',
      });
    });

    it('should return 403 if emailVerified is string 0', async () => {
      const mockUser = {
        id: 1,
        email: 'joao@test.com',
        emailVerified: '0',
        validPassword: jest.fn().mockResolvedValue(true),
      };

      User.findOne.mockResolvedValue(mockUser);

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

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        message: 'Confirme seu e-mail antes de entrar: enviamos um link quando você criou a conta.',
      });
    });
  });
});
