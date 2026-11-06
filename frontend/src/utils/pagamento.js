import api from '../services/api';

/**
 * Chamadas de pagamento de um pedido ja criado, usadas pelo checkout e pelo
 * "Pagar agora" do detalhe do pedido. O valor cobrado e sempre o do
 * servidor (PaymentController.resolvePixAmount), nunca um numero daqui.
 */

export async function gerarPix({ orderId, user, cpf }) {
  const nome = (user?.name || '').trim().split(/\s+/);
  const { data } = await api.post('/payments/create-pix', {
    orderId,
    payerEmail: user.email,
    payerFirstName: nome[0] || '',
    payerLastName: nome.slice(1).join(' '),
    payerCpf: cpf,
  });
  return data;
}

/** Leva ao Checkout Pro do Mercado Pago (cartao ou boleto). */
export async function irParaMercadoPago(orderId) {
  const { data } = await api.post('/payments/create-preference', { orderId });
  window.location.href = data.sandboxInitPoint || data.initPoint;
}
