const crypto = require('crypto');
const { MercadoPagoConfig, Payment, Preference } = require('mercadopago');
const { Order, OrderItem, Product, User, StoreSetting } = require('../models');
const EmailService = require('../services/EmailService');
const logger = require('../utils/logger');

/**
 * Verifies the Mercado Pago webhook signature.
 * Uses MERCADOPAGO_WEBHOOK_SECRET configured in the MP dashboard under "Notificações".
 * Returns true if valid (or if secret is not configured — logs a warning).
 */
function verifyMpWebhookSignature(req) {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      logger.error('[Webhook] MERCADOPAGO_WEBHOOK_SECRET not set — rejecting webhook in production');
      return false;
    }
    logger.warn('[Webhook] MERCADOPAGO_WEBHOOK_SECRET not set — webhook signature verification is DISABLED (development only)');
    return true;
  }

  const xSignature = req.headers['x-signature'];
  const xRequestId = req.headers['x-request-id'];
  // data.id can come from query string (IPN) or body (webhooks v2)
  const dataId = req.query['data.id'] || req.body?.data?.id;

  if (!xSignature || !xRequestId || !dataId) {
    logger.warn('[Webhook] Missing signature headers — rejecting request');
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
    logger.warn('[Webhook] Malformed x-signature header');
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
  logger.warn('⚠️  MERCADOPAGO_ACCESS_TOKEN not set - payments will not work');
}

const mpClient = new MercadoPagoConfig({
  accessToken: (process.env.MERCADOPAGO_ACCESS_TOKEN || '').trim(),
  options: { timeout: 5000 },
});

const mpPayment = new Payment(mpClient);
const mpPreference = new Preference(mpClient);

/**
 * Calcula quanto cobrar de fato num pagamento PIX.
 *
 * A loja anuncia desconto no PIX em tres lugares (badge do checkout, card de
 * produto e pagina de detalhe), mas nenhum deles chegava ao valor cobrado: o
 * Mercado Pago recebia `order.totalPrice` cheio. O cliente via um preco e era
 * debitado outro — divergencia entre oferta e cobranca.
 *
 * Regras (espelhadas em frontend/src/utils/pricing.js):
 *  - o desconto incide APENAS sobre os itens, nunca sobre o frete;
 *  - cada item usa o percentual do proprio produto;
 *  - `pixDiscountPercent` nulo significa "nao definido" e cai no padrao da
 *    loja; zero significa zero mesmo.
 *
 * @returns {Promise<{discount: number, charged: number}>}
 */
async function resolvePixAmount(order) {
  const items = await OrderItem.findAll({
    where: { orderId: order.id },
    include: [{ model: Product, attributes: ['id', 'pixDiscountPercent'] }],
  });

  const storeRow = await StoreSetting.findOne({ where: { key: 'pixDiscount' } });
  const storePercent = parseFloat(storeRow && storeRow.value) || 0;

  let discount = 0;
  for (const item of items) {
    const raw = item.Product ? item.Product.pixDiscountPercent : null;
    const definido = raw !== null && raw !== undefined && raw !== '';
    const percent = definido ? parseFloat(raw) : storePercent;
    if (!Number.isFinite(percent) || percent <= 0) continue;

    const lineTotal = parseFloat(item.subtotal) || 0;
    // Arredonda por linha, igual ao frontend, para os dois chegarem ao
    // mesmo centavo em carrinhos com varios itens.
    discount += Math.round(lineTotal * percent) / 100;
  }

  discount = Math.round(discount * 100) / 100;

  const total = parseFloat(order.totalPrice) || 0;
  // O desconto nunca pode zerar nem inverter a cobranca: um percentual mal
  // cadastrado no admin nao deve gerar cobranca de R$ 0 no gateway.
  const charged = Math.max(0.01, Math.round((total - discount) * 100) / 100);

  return { discount: Math.round((total - charged) * 100) / 100, charged };
}

/**
 * Forma de pagamento como o Mercado Pago informa no pagamento aprovado. Antes
 * so o PIX gravava "pix", na hora de gerar o codigo: quem pagava no cartao ou
 * boleto ficava sem forma registrada, e quem gerava o PIX e depois pagava no
 * cartao ficava marcado como PIX.
 */
function formaDePagamento(payment) {
  if (payment.payment_method_id === 'pix') return 'pix';
  const porTipo = { credit_card: 'credit_card', debit_card: 'debit_card', ticket: 'boleto', account_money: 'account_money' };
  return porTipo[payment.payment_type_id] || payment.payment_type_id || null;
}

/**
 * Da o pedido por pago a partir de um pagamento aprovado do Mercado Pago.
 * Webhook e consulta de status passam por aqui: a consulta marcava o pedido
 * como pago sem conferir o valor, que so o webhook conferia.
 *
 * @returns {Promise<boolean>} true se o pedido passou a pago agora
 */
async function confirmarPagamento(order, payment) {
  if (order.paymentStatus === 'completed') return false;

  /* `status: approved` sozinho nao diz QUANTO entrou — um pagamento parcial,
     ou em outra moeda, marcaria o pedido como quitado do mesmo jeito. */
  const expected = parseFloat(order.amountCharged != null ? order.amountCharged : order.totalPrice) || 0;
  const paid = Number(payment.transaction_amount);
  const currencyOk = !payment.currency_id || payment.currency_id === 'BRL';
  // Tolerancia de um centavo para arredondamento do gateway.
  if (!currencyOk || !Number.isFinite(paid) || Math.abs(paid - expected) > 0.01) {
    logger.error('[Pagamento] Valor divergente — pedido NAO marcado como pago:', {
      orderId: order.id, expected, paid, currency: payment.currency_id,
    });
    return false;
  }

  order.paymentStatus = 'completed';
  order.mercadoPagoId = String(payment.id);
  order.paymentMethod = formaDePagamento(payment) || order.paymentMethod;
  order.status = 'processing';
  await order.save();
  setImmediate(() => { sendOrderConfirmationEmail(order.id); });
  return true;
}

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
    logger.error('[EMAIL_FAILURE] Order confirmation after payment failed:', {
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

    // No cartao/checkout pro nao ha desconto PIX: o valor cobrado e o total.
    // Registrar isso deixa a conferencia do webhook valida para os dois fluxos.
    order.amountCharged = parseFloat(order.totalPrice) || 0;
    order.pixDiscount = 0;
    await order.save();

    res.json({
      preferenceId: preference.id,
      initPoint: preference.init_point,
      sandboxInitPoint: preference.sandbox_init_point,
    });
  } catch (error) {
    logger.error('[PaymentController] createPreference error:', error?.message, error?.cause, JSON.stringify(error?.response?.data || {}));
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

    const { discount: pixDiscount, charged } = await resolvePixAmount(order);

    const payment = await mpPayment.create({
      body: {
        transaction_amount: charged,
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
    order.pixDiscount = pixDiscount;
    order.amountCharged = charged;
    await order.save();

    res.json({
      paymentId: payment.id,
      status: payment.status,
      amountCharged: charged,
      pixDiscount,
      pixCopyPaste: payment.point_of_interaction?.transaction_data?.qr_code,
      pixQrCodeBase64: payment.point_of_interaction?.transaction_data?.qr_code_base64,
      expiresAt: payment.date_of_expiration,
    });
  } catch (error) {
    logger.error('[PaymentController] createPixPayment error:', error?.message);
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

    // Valor divergente: o pedido nao vira pago, e a tela segue esperando.
    const pago = internalStatus === 'completed'
      ? (await confirmarPagamento(order, payment)) || order.paymentStatus === 'completed'
      : false;

    res.json({ paymentId: payment.id, status: payment.status, internalStatus: internalStatus === 'completed' && !pago ? 'pending' : internalStatus });
  } catch (error) {
    logger.error('[PaymentController] getPaymentStatus error:', error?.message);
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
    logger.warn('[Webhook] Invalid MP signature — request rejected');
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
        await confirmarPagamento(order, payment);
      } else if (['rejected', 'cancelled'].includes(payment.status)) {
        order.paymentStatus = 'failed';
        await order.save();
      }
    }

    res.sendStatus(200);
  } catch (error) {
    logger.error('[PaymentController] webhook error:', error?.message);
    res.sendStatus(200); // Always 200 to prevent MP retries
  }
};

// Exposto para teste.
exports._confirmarPagamento = confirmarPagamento;
exports._formaDePagamento = formaDePagamento;
