/**
 * Conta do desconto de cupom, num lugar so.
 *
 * O pedido (OrderController.createOrder) e a validacao exibida no carrinho
 * (POST /api/coupons/validate) usavam contas diferentes: a validacao nao
 * arredondava ao centavo, entao um cupom de 10% sobre R$ 123,45 mostrava
 * R$ 12,345 de desconto e o pedido cobrava R$ 12,35 — centavos de diferenca
 * entre o anunciado e o cobrado.
 */

const round2 = (value) => Math.round((parseFloat(value) || 0) * 100) / 100;

/**
 * Desconto que o cupom da sobre um subtotal de itens (antes do frete).
 * Nao confere validade, uso ou pedido minimo — so a conta.
 *
 * @param {{discountType:string, discountValue:string|number}} coupon
 * @param {number} subtotal
 */
function descontoDoCupom(coupon, subtotal) {
  const base = round2(subtotal);
  const desconto = coupon.discountType === 'percentage'
    ? round2((base * parseFloat(coupon.discountValue)) / 100)
    : round2(coupon.discountValue);
  return Math.min(desconto, base);
}

module.exports = { descontoDoCupom, round2 };
