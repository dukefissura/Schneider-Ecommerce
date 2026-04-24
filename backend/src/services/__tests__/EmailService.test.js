const EmailService = require('../EmailService');

jest.mock('nodemailer', () => ({
  createTransport: jest.fn(() => ({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test123' }),
    verify: jest.fn().mockResolvedValue(true),
  })),
}));

describe('EmailService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EMAIL_FROM = 'test@example.com';
    process.env.FRONTEND_URL = 'http://localhost:3000';
  });

  describe('Template Generation', () => {
    it('should generate welcome email template', () => {
      const template = EmailService.getWelcomeTemplate('João Silva');

      expect(template).toContain('</html>');
      expect(template).toContain('João Silva');
      expect(template).toContain('http://localhost:3000');
      expect(template).toContain('Conta criada com sucesso');
    });

    it('should generate order confirmation template', () => {
      const order = {
        id: 12345,
        createdAt: new Date(),
        status: 'pending',
        items: [
          {
            name: 'Furadeira',
            quantity: 1,
            price: 299.90,
            Product: { name: 'Furadeira' },
          },
        ],
      };

      const template = EmailService.getOrderConfirmationTemplate(
        order,
        'Maria Silva'
      );

      expect(template).toContain('</html>');
      expect(template).toContain('Maria Silva');
      expect(template).toContain('12345');
      expect(template).toContain('Furadeira');
      expect(template).toContain('299.90');
    });

    it('should generate password reset template', () => {
      const resetUrl = 'http://localhost:3000/reset?token=abc123';

      const template = EmailService.getPasswordResetTemplate(
        'João Silva',
        resetUrl
      );

      expect(template).toContain('</html>');
      expect(template).toContain('João Silva');
      expect(template).toContain(resetUrl);
      expect(template).toContain('1 hora');
    });

    it('should generate shipping notification template', () => {
      const order = { id: 12345, createdAt: new Date() };
      const trackingInfo = {
        trackingNumber: 'BR123456',
        carrier: 'Sedex',
        estimatedDelivery: '5 dias',
      };

      const template = EmailService.getShippingTemplate(
        order,
        'João',
        trackingInfo
      );

      expect(template).toContain('</html>');
      expect(template).toContain('BR123456');
      expect(template).toContain('Sedex');
      expect(template).toContain('5 dias');
    });

    it('should generate delivery notification template', () => {
      const order = { id: 12345 };

      const template = EmailService.getDeliveryTemplate(order, 'João');

      expect(template).toContain('</html>');
      expect(template).toContain('João');
      expect(template).toContain('entregue');
    });
  });

  describe('HTML Stripping', () => {
    it('should strip HTML tags for text version', () => {
      const html = '<p>Hello <strong>World</strong></p>';
      const text = EmailService.stripHtml(html);

      expect(text).not.toContain('<p>');
      expect(text).not.toContain('</strong>');
      expect(text).toContain('Hello');
      expect(text).toContain('World');
    });
  });

  describe('Email Template Validation', () => {
    it('should include responsive CSS in templates', () => {
      const template = EmailService.getWelcomeTemplate('Test User');

      expect(template).toContain('style=');
      expect(template).toContain('max-width');
      expect(template).toContain('padding');
      expect(template).toContain('color');
    });

    it('should include unsubscribe footer in templates', () => {
      const order = {
        id: 1,
        createdAt: new Date(),
        items: [],
      };

      const templates = [
        EmailService.getOrderConfirmationTemplate(order, 'Test'),
        EmailService.getWelcomeTemplate('Test'),
        EmailService.getDeliveryTemplate(order, 'Test'),
      ];

      templates.forEach((template) => {
        expect(template).toContain('e-mail autom');
        expect(template).toContain('© 2026');
      });
    });

    it('should have proper HTML structure', () => {
      const template = EmailService.getWelcomeTemplate('Test');

      expect(template).toMatch(/<html[\s>]/i);
      expect(template).toMatch(/<head[\s>]/i);
      expect(template).toMatch(/<body[\s>]/i);
      expect(template).toMatch(/<\/html>/i);
    });

    it('should include meta charset UTF-8', () => {
      const template = EmailService.getWelcomeTemplate('Test');

      expect(template).toContain('UTF-8');
      expect(template).toContain('charset');
    });
  });

  describe('Email Content Validation', () => {
    it('order template should show all items', () => {
      const order = {
        id: 1,
        createdAt: new Date(),
        status: 'pending',
        items: [
          { name: 'Item 1', quantity: 1, price: 100, Product: { name: 'Item 1' } },
          { name: 'Item 2', quantity: 2, price: 50, Product: { name: 'Item 2' } },
          { name: 'Item 3', quantity: 3, price: 30, Product: { name: 'Item 3' } },
        ],
      };

      const template = EmailService.getOrderConfirmationTemplate(order, 'Test');

      expect(template).toContain('Item 1');
      expect(template).toContain('Item 2');
      expect(template).toContain('Item 3');
    });

    it('should calculate correct total in order template', () => {
      const order = {
        id: 1,
        createdAt: new Date(),
        status: 'pending',
        items: [
          { name: 'Item 1', quantity: 2, price: 100, Product: { name: 'Item 1' } },
          { name: 'Item 2', quantity: 3, price: 50, Product: { name: 'Item 2' } },
        ],
      };

      const template = EmailService.getOrderConfirmationTemplate(order, 'Test');

      // Total: (2 * 100) + (3 * 50) = 350
      expect(template).toContain('350');
    });
  });

  describe('Template Security', () => {
    it('should escape user input in templates', () => {
      const maliciousName = '<script>alert("xss")</script>';
      const template = EmailService.getWelcomeTemplate(maliciousName);

      // Input deve ser escapado — script nao deve aparecer cru
      expect(template).not.toContain('<script>alert');
      expect(template).toContain('&lt;script&gt;');
    });
  });
});
