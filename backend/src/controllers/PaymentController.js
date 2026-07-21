const crypto = require('crypto');
const { MercadoPagoConfig, Payment, Preference } = require('mercadopago');
const { Order, OrderItem, Product, User } = require('../models');
const EmailService = require('../services/EmailService');

/**
 * Verifies the Mercado Pago webhook signature.
 * Uses MERCADOPAGO_WEBHOOK_SECRET configured in the MP dashboard under "Notificações".
 * Returns true if valid (or if secret is not configured — logs a warning).
 */
function verifyMpWebhookSignature(req) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      console.error('[Webhook] MERCADOPAGO_WEBHOOK_SECRET not set — rejecting webhook in production');
      return false;
    }
    console.warn('[Webhook] MERCADOPAGO_WEBHOOK_SECRET not set — webhook signature verification is DISABLED (development only)');
    return true;
  }

  const xSignature = req.headers['x-signature'];
  const xRequestId = req.headers['x-request-id'];
  // data.id can come from query string (IPN) or body (webhooks v2)
  const dataId = req.query['data.id'] || req.body?.data?.id;

  if (!xSignature || !xRequestId || !dataId) {
    console.warn('[Webhook] Missing signature headers — rejecting request');
    return false;
  }

  // Parse ts and v1 from "ts=<timestamp>,v1=<hmac>"
  const parts = {};
  xSignature.split(',').forEach(part => {
    const eqIdx = part.indexOf('=');
    if (eqIdx !== -1) parts[part.slice(0, eqIdx).trim()] = part.slice(eqIdx + 1).trim();
  });

  const { ts, v1 } = parts;
  if (!ts || !v1) {
    console.warn('[Webhook] Malformed x-signature header');
    return false;
  }

  // MP signed string format: "id:<dataId>;request-id:<xRequestId>;ts:<ts>;"
  const signedString = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const expected = crypto.createHmac('sha256', secret).update(signedString).digest('hex');

  try {
    return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(v1, 'hex'));
  } catch {
    return false;
  }
}

if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
  console.warn('⚠️  MERCADOPAGO_ACCESS_TOKEN not set - payments will not work');
}

const mpClient = new MercadoPagoConfig({
  accessToken: (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim(),
  options: { timeout: 5000 },
});

const mpPayment = new Payment(mpClient);
const mpPreference = new Preference(mpClient);

function canAccessOrder(reqUser, order) {
  if (!reqUser || !order) return false;
  if (reqUser.role === 'admin') return true;
  return Number(order.userId) === Number(reqUser.id);
}

async function sendOrderConfirmationEmail(orderId) {
  try {
    const orderWithItems = await Order.findByPk(orderId, {
      include: [
        { model: OrderItem, include: [{ model: Product }] },
        { model: User, attributes: ['id', 'name', 'email'] },
      ],
    });

    const user = orderWithItems?.User;
    if (!orderWithItems || !user || !user.email) {
      return;
    }

    await EmailService.sendOrderConfirmation(orderWithItems, user.email, user.name);
  } catch (error) {
    console.error('[EMAIL_FAILURE] Order confirmation after payment failed:', {
      orderId,
      error: error.message,
    });
  }
}

/**
 * POST /api/payments/create-preference
 * Creates a Mercado Pago checkout preference (redirect / brick)
 */
exports.createPreference = async (req, res) => {
  try {
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
      return res.status(500).json({ message: 'Serviço de pagamento não configurado.' });
    }

    const { orderId } = req.body;

    const order = await Order.findByPk(orderId);
    if (!order) return res.status(404).json({ message: 'Pedido não encontrado.' });
    if (!canAccessOrder(req.user, order)) {
      return res.status(403).json({ message: 'Acesso negado ao pedido.' });
    }
    if (order.paymentStatus !== 'pending') {
      return res.status(400).json({ message: 'Pedido já pago.' });
    }

    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    const preference = await mpPreference.create({
      body: {
        external_reference: String(order.id),
        items: [
          {
            id: String(order.id),
            title: `Pedido #${order.orderNumber}`,
            quantity: 1,
            unit_price: Number(order.totalPrice),
            currency_id: 'BRL',
          },
        ],
        payment_methods: {
          installments: 12,
          excluded_payment_types: [],
        },
        back_urls: {
          success: `${baseUrl}/order-confirmation/${order.id}?payment=success`,
          failure: `${baseUrl}/checkout?payment=failure`,
          pending: `${baseUrl}/order-confirmation/${order.id}?payment=pending`,
        },
        auto_return: 'approved',
        notification_url: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/payments/webhook`,
        statement_descriptor: 'FERRAGEM URUGUAIANA',
      },
    });

    res.json({
      preferenceId: preference.id,
      initPoint: preference.init_point,
      sandboxInitPoint: preference.sandbox_init_point,
    });
  } catch (error) {
    console.error('[PaymentController] createPreference error:', error?.message, error?.cause, JSON.stringify(error?.response?.data || {}));
    res.status(500).json({
      message: 'Erro ao criar preferência de pagamento.',
      ...(process.env.NODE_ENV === 'development' && { error: error.message }),
    });
  }
};

/**
 * POST /api/payments/create-pix
 * Creates a PIX payment directly (transparent checkout)
 */
exports.createPixPayment = async (req, res) => {
  try {
    if (!process.env.MERCADOPAGO_ACCESS_TOKEN) {
      return res.status(500).json({ message: 'Serviço de pagamento não configurado.' });
    }

    const { orderId, payerEmail, payerFirstName, payerLastName, payerCpf } = req.body;

    if (!orderId || !payerEmail || !payerCpf) {
      return res.status(400).json({ message: 'Dados do pagador obrigatórios: email e CPF.' });
    }

    const order = await Order.findByPk(orderId);
    if (!order) return res.status(404).json({ message: 'Pedido não encontrado.' });
    if (!canAccessOrder(req.user, order)) {
      return res.status(403).json({ message: 'Acesso negado ao pedido.' });
    }
    if (order.paymentStatus !== 'pending') {
      return res.status(400).json({ message: 'Pedido já pago.' });
    }

    const payment = await mpPayment.create({
      body: {
        transaction_amount: Number(order.totalPrice),
        description: `Pedido #${order.orderNumber}`,
        payment_method_id: 'pix',
        external_reference: String(order.id),
        notification_url: `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/payments/webhook`,
        payer: {
          email: payerEmail,
          first_name: payerFirstName || '',
          last_name: payerLastName || '',
          identification: { type: 'CPF', number: payerCpf.replace(/\D/g, '') },
        },
      },
    });

    order.mercadoPagoId = String(payment.id);
    order.paymentMethod = 'pix';
    await order.save();

    res.json({
      paymentId: payment.id,
      status: payment.status,
      pixCopyPaste: payment.point_of_interaction?.transaction_data?.qr_code,
      pixQrCodeBase64: payment.point_of_interaction?.transaction_data?.qr_code_base64,
      expiresAt: payment.date_of_expiration,
    });
  } catch (error) {
    console.error('[PaymentController] createPixPayment error:', error?.message);
    res.status(500).json({ message: 'Erro ao criar pagamento PIX.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * GET /api/payments/status/:paymentId
 * Polls payment status
 */
exports.getPaymentStatus = async (req, res) => {
  try {
    const { paymentId } = req.params;
    const payment = await mpPayment.get({ id: paymentId });

    if (!payment) return res.status(404).json({ message: 'Pagamento não encontrado.' });

    const order = payment.external_reference
      ? await Order.findByPk(payment.external_reference)
      : null;

    if (!order) {
      return res.status(404).json({ message: 'Pedido do pagamento não encontrado.' });
    }

    if (!canAccessOrder(req.user, order)) {
      return res.status(403).json({ message: 'Acesso negado ao status do pagamento.' });
    }

    const mpStatusMap = { approved: 'completed', rejected: 'failed', cancelled: 'failed' };
    const internalStatus = mpStatusMap[payment.status] || 'pending';

    if (internalStatus === 'completed') {
      if (order.paymentStatus !== 'completed') {
        order.paymentStatus = 'completed';
        order.mercadoPagoId = String(payment.id);
        order.status = 'processing';
        await order.save();

        setImmediate(() => {
          sendOrderConfirmationEmail(order.id);
        });
      }
    }

    res.json({ paymentId: payment.id, status: payment.status, internalStatus });
  } catch (error) {
    console.error('[PaymentController] getPaymentStatus error:', error?.message);
    res.status(500).json({ message: 'Erro ao consultar pagamento.', ...(process.env.NODE_ENV === 'development' && { error: error.message }) });
  }
};

/**
 * POST /api/payments/webhook
 * Receives Mercado Pago notifications (IPN)
 */
exports.handleWebhook = async (req, res) => {
  // Verify signature before processing any payment state changes
  if (!verifyMpWebhookSignature(req)) {
    console.warn('[Webhook] Invalid MP signature — request rejected');
    return res.sendStatus(401);
  }

  try {
    const { type, data } = req.body;

    if (type === 'payment' && data?.id) {
      const payment = await mpPayment.get({ id: data.id });
      const orderId = payment.external_reference;

      if (!orderId) { res.sendStatus(200); return; }

      const order = await Order.findByPk(orderId);
      if (!order) { res.sendStatus(200); return; }

      if (payment.status === 'approved') {
        if (order.paymentStatus !== 'completed') {
          order.paymentStatus = 'completed';
          order.mercadoPagoId = String(payment.id);
          order.status = 'processing';
          await order.save();

          setImmediate(() => {
            sendOrderConfirmationEmail(order.id);
          });
        }
      } else if (['rejected', 'cancelled'].includes(payment.status)) {
        order.paymentStatus = 'failed';
        await order.save();
      }
    }

    res.sendStatus(200);
  } catch (error) {
    console.error('[PaymentController] webhook error:', error?.message);
    res.sendStatus(200); // Always 200 to prevent MP retries
  }
};
