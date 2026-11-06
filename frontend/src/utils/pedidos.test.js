import { describe, it, expect } from 'vitest';
import { aguardandoPagamento, eRetirada, etapasDoPedido } from './pedidos';

const ids = (pedido) => etapasDoPedido(pedido).map((e) => `${e.id}${e.feita ? '+' : '-'}`);

describe('etapasDoPedido', () => {
  it('entrega: enviado e entregue; so o pedido feito tem data', () => {
    const p = { status: 'shipped', paymentStatus: 'completed', shippingMethod: 'Padrão', createdAt: '2026-10-01' };
    expect(ids(p)).toEqual(['feito+', 'pago+', 'separacao+', 'enviado+', 'entregue-']);
    expect(etapasDoPedido(p).filter((e) => e.data)).toHaveLength(1);
  });

  it('retirada nao tem "enviado" — vai de separado a pronto e a retirado', () => {
    const p = { status: 'processing', paymentStatus: 'completed', shippingMethod: 'pickup' };
    expect(ids(p)).toEqual(['feito+', 'pago+', 'separacao+', 'pronto-', 'entregue-']);
    expect(ids({ ...p, status: 'ready_for_pickup' })).toEqual(['feito+', 'pago+', 'separacao+', 'pronto+', 'entregue-']);
  });

  it('reconhece retirada de pedido antigo pelo texto do endereco', () => {
    expect(eRetirada({ shippingMethod: null, shippingAddress: 'Retirada na loja — Rua X' })).toBe(true);
  });

  it('cancelado nao fica "aguardando pagamento"', () => {
    expect(aguardandoPagamento({ status: 'cancelled', paymentStatus: 'pending' })).toBe(false);
    expect(aguardandoPagamento({ status: 'pending', paymentStatus: 'pending' })).toBe(true);
  });
});
