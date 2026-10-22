/**
 * Rotulos e linha do tempo dos pedidos do cliente, num lugar so: a lista
 * (Meus pedidos) e o detalhe mostravam o mesmo status com textos e cores
 * diferentes, e o detalhe usava cinco hex fora da paleta.
 */

export const STATUS_PEDIDO = {
  pending: { label: 'Recebido', tone: 'neutral' },
  processing: { label: 'Em separação', tone: 'info' },
  ready_for_pickup: { label: 'Pronto para retirada', tone: 'primary' },
  shipped: { label: 'Enviado', tone: 'primary' },
  delivered: { label: 'Entregue', tone: 'success' },
  cancelled: { label: 'Cancelado', tone: 'danger' },
};

export const FILTROS_STATUS = [
  { id: '', label: 'Todos' },
  { id: 'pending', label: 'Recebidos' },
  { id: 'processing', label: 'Em separação' },
  { id: 'ready_for_pickup', label: 'Prontos para retirada' },
  { id: 'shipped', label: 'Enviados' },
  { id: 'delivered', label: 'Entregues' },
  { id: 'cancelled', label: 'Cancelados' },
];

/** O servidor grava 'pickup' como metodo; pedidos antigos so tem o texto. */
export const eRetirada = (pedido) =>
  pedido?.shippingMethod === 'pickup' || /^Retirada na loja/i.test(pedido?.shippingAddress || '');

export const aguardandoPagamento = (pedido) =>
  pedido?.status !== 'cancelled' && pedido?.paymentStatus !== 'completed';

const ORDEM = ['pending', 'processing', 'ready_for_pickup', 'shipped', 'delivered'];

/**
 * Etapas da linha do tempo. So o "pedido feito" tem data: o sistema nao
 * registra quando cada status mudou, entao nao inventamos horario.
 * Na retirada nao ha "enviado": vai de separado a pronto e a retirado.
 */
export function etapasDoPedido(pedido) {
  const nivel = ORDEM.indexOf(pedido.status);
  const pago = pedido.paymentStatus === 'completed';
  const etapas = [
    { id: 'feito', label: 'Pedido feito', feita: true, data: pedido.createdAt },
    { id: 'pago', label: 'Pagamento confirmado', feita: pago },
    { id: 'separacao', label: 'Em separação', feita: nivel >= 1 },
  ];
  if (eRetirada(pedido)) {
    etapas.push({ id: 'pronto', label: 'Pronto para retirada', feita: nivel >= 2 });
    etapas.push({ id: 'entregue', label: 'Retirado na loja', feita: nivel >= 4 });
  } else {
    etapas.push({ id: 'enviado', label: 'Enviado', feita: nivel >= 3 });
    etapas.push({ id: 'entregue', label: 'Entregue', feita: nivel >= 4 });
  }
  return etapas;
}
